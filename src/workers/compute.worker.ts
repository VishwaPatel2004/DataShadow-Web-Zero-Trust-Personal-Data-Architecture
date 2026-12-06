import { transformProfileToMinimized } from '../lib/privacy/transformer';
import {
  WorkerComputeError,
  WorkerComputeRequest,
  WorkerComputeResponse,
} from '../lib/privacy/types';

interface WorkerEndpoint {
  onmessage: ((event: MessageEvent<WorkerComputeRequest>) => void) | null;
  postMessage: (message: WorkerComputeResponse | WorkerComputeError) => void;
}

const workerCtx = globalThis as typeof globalThis & WorkerEndpoint;

workerCtx.onmessage = async (event: MessageEvent<WorkerComputeRequest>) => {
  const { requestId, profile, salt } = event.data;

  try {
    const artifacts = await transformProfileToMinimized(profile, salt);
    const response: WorkerComputeResponse = {
      requestId,
      ok: true,
      artifacts,
    };
    workerCtx.postMessage(response);
  } catch (err: unknown) {
    const errorMessage =
      err instanceof Error ? err.message : 'Unknown Web Worker transformation failure';
    const errorResponse: WorkerComputeError = {
      requestId,
      ok: false,
      error: errorMessage,
    };
    workerCtx.postMessage(errorResponse);
  }
};

export {};
