import type { Metadata } from 'next';
import { isToken } from '@/lib/auth-errors';
import { VerifyEmail } from './verify-email';

export const metadata: Metadata = { title: 'Confirm your email', robots: { index: false } };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  return <VerifyEmail token={typeof token === 'string' && isToken(token) ? token : null} />;
}
