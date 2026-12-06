import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'DataShadow Web — Zero-Trust Personal Data Architecture',
  description:
    "SNH'26 Web Development Track flagship: browser-first Smart FinHealth & Benefit Eligibility Advisor keeping raw PII strictly local while computing global benchmarks on minimized vectors.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-950 font-sans text-slate-100">
        {children}
      </body>
    </html>
  );
}
