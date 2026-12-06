import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { DEFAULT_BENCHMARK_RULESET } from '../privacy/presets';
import { WireMinimizedPayload, postZeroTrustJson } from '../privacy/transformer';
import { BenchmarkRuleset, RawPersonalProfile } from '../privacy/types';

export interface QueuedMinimizedSyncItem {
  queueId: string;
  queuedAt: string;
  reason: 'OFFLINE_MODE' | 'DEGRADED_2G_MODE';
  payload: WireMinimizedPayload;
}

interface DataShadowDB extends DBSchema {
  localVault: {
    key: string;
    value: RawPersonalProfile;
  };
  benchmarkCache: {
    key: string;
    value: BenchmarkRuleset;
  };
  syncQueue: {
    key: string;
    value: QueuedMinimizedSyncItem;
  };
}

const DB_NAME = 'datashadow_zero_trust_db';
const DB_VERSION = 1;
const ACTIVE_PROFILE_KEY = 'active_user_profile';
const BENCHMARK_CACHE_KEY = 'global_finhealth_ruleset';

// Deterministic in-memory fallback when running in headless Node/SSR environments without IndexedDB
const memoryVault = new Map<string, RawPersonalProfile>();
const memoryBenchmarks = new Map<string, BenchmarkRuleset>();
const memorySyncQueue = new Map<string, QueuedMinimizedSyncItem>();

let dbPromise: Promise<IDBPDatabase<DataShadowDB>> | null = null;

function hasIndexedDbSupport(): boolean {
  return typeof globalThis !== 'undefined' && typeof globalThis.indexedDB !== 'undefined';
}

function getDatabase(): Promise<IDBPDatabase<DataShadowDB>> {
  if (!dbPromise) {
    dbPromise = openDB<DataShadowDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('localVault')) {
          db.createObjectStore('localVault');
        }
        if (!db.objectStoreNames.contains('benchmarkCache')) {
          db.createObjectStore('benchmarkCache');
        }
        if (!db.objectStoreNames.contains('syncQueue')) {
          db.createObjectStore('syncQueue', { keyPath: 'queueId' });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveProfileToLocalVault(profile: RawPersonalProfile): Promise<void> {
  if (!hasIndexedDbSupport()) {
    memoryVault.set(ACTIVE_PROFILE_KEY, profile);
    return;
  }
  const db = await getDatabase();
  await db.put('localVault', profile, ACTIVE_PROFILE_KEY);
}

export async function loadProfileFromLocalVault(): Promise<RawPersonalProfile | null> {
  if (!hasIndexedDbSupport()) {
    return memoryVault.get(ACTIVE_PROFILE_KEY) ?? null;
  }
  const db = await getDatabase();
  const stored = await db.get('localVault', ACTIVE_PROFILE_KEY);
  return stored ?? null;
}

export async function cacheBenchmarkRuleset(ruleset: BenchmarkRuleset): Promise<void> {
  if (!hasIndexedDbSupport()) {
    memoryBenchmarks.set(BENCHMARK_CACHE_KEY, ruleset);
    return;
  }
  const db = await getDatabase();
  await db.put('benchmarkCache', ruleset, BENCHMARK_CACHE_KEY);
}

export async function getCachedBenchmarkRuleset(): Promise<BenchmarkRuleset> {
  if (!hasIndexedDbSupport()) {
    const cached = memoryBenchmarks.get(BENCHMARK_CACHE_KEY);
    if (cached) return cached;
    memoryBenchmarks.set(BENCHMARK_CACHE_KEY, DEFAULT_BENCHMARK_RULESET);
    return DEFAULT_BENCHMARK_RULESET;
  }

  const db = await getDatabase();
  const existing = await db.get('benchmarkCache', BENCHMARK_CACHE_KEY);
  if (existing) {
    return existing;
  }
  await db.put('benchmarkCache', DEFAULT_BENCHMARK_RULESET, BENCHMARK_CACHE_KEY);
  return DEFAULT_BENCHMARK_RULESET;
}

export async function enqueueMinimizedSync(
  payload: WireMinimizedPayload,
  reason: 'OFFLINE_MODE' | 'DEGRADED_2G_MODE'
): Promise<QueuedMinimizedSyncItem> {
  const item: QueuedMinimizedSyncItem = {
    queueId: `sync_${payload.anonCohortHash.slice(3, 11)}_${Date.now()}`,
    queuedAt: new Date().toISOString(),
    reason,
    payload,
  };

  if (!hasIndexedDbSupport()) {
    // Deduplicate by anonCohortHash so repeated keystrokes offline keep queue compact
    for (const [key, existing] of memorySyncQueue.entries()) {
      if (existing.payload.anonCohortHash === payload.anonCohortHash) {
        memorySyncQueue.delete(key);
      }
    }
    memorySyncQueue.set(item.queueId, item);
    return item;
  }

  const db = await getDatabase();
  const allExisting = await db.getAll('syncQueue');
  const tx = db.transaction('syncQueue', 'readwrite');
  for (const existing of allExisting) {
    if (existing.payload.anonCohortHash === payload.anonCohortHash) {
      await tx.store.delete(existing.queueId);
    }
  }
  await tx.store.put(item);
  await tx.done;

  return item;
}

export async function listQueuedSyncItems(): Promise<QueuedMinimizedSyncItem[]> {
  if (!hasIndexedDbSupport()) {
    return Array.from(memorySyncQueue.values());
  }
  const db = await getDatabase();
  return db.getAll('syncQueue');
}

export async function clearOfflineSyncQueue(): Promise<void> {
  if (!hasIndexedDbSupport()) {
    memorySyncQueue.clear();
    return;
  }
  const db = await getDatabase();
  await db.clear('syncQueue');
}

export interface FlushQueueResult {
  flushedCount: number;
  remainingCount: number;
}

/**
 * Flushes queued minimized vectors to /api/aggregate once connectivity returns to ONLINE.
 * Never transmits raw vault data—every queued item passes assertClientEgressSafe() inside postZeroTrustJson().
 */
export async function flushOfflineSyncQueue(): Promise<FlushQueueResult> {
  const items = await listQueuedSyncItems();
  if (items.length === 0) {
    return { flushedCount: 0, remainingCount: 0 };
  }

  await postZeroTrustJson<{ ok: boolean }>('/api/aggregate', {
    vectors: items.map((i) => i.payload),
  });

  await clearOfflineSyncQueue();
  return { flushedCount: items.length, remainingCount: 0 };
}
