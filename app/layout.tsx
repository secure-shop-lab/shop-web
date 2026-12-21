import type { Metadata } from 'next';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Shop', template: '%s | Shop' },
  description: 'Well-made things for everyday use, delivered across the UK.',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Render every page per request, so each gets a fresh CSP nonce (proxy.ts).
  // A statically built page would carry scripts without the nonce and be blocked.
  await connection();

  return (
    <html lang="en-GB">
      <body className="min-h-screen bg-stone-50 font-sans text-stone-900 antialiased">
        <header className="border-b border-stone-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <a href="/" className="text-lg font-semibold tracking-tight">
              Shop
            </a>
            <nav aria-label="Account" className="flex items-center gap-5 text-sm">
              <span className="hidden text-stone-500 sm:inline">Free UK delivery over £50</span>
              <a href="/account" className="hover:underline">
                Account
              </a>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
        <footer className="mx-auto max-w-6xl px-6 py-10 text-xs text-stone-500">
          Prices include VAT. 14-day returns on all orders.
        </footer>
      </body>
    </html>
  );
}
