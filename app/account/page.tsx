import type { Metadata } from 'next';
import { Account } from './account';

export const metadata: Metadata = { title: 'Your account', robots: { index: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ setup?: string | string[] }> }) {
  const { setup } = await searchParams;
  return <Account startTwoFactor={setup === '2fa'} />;
}
