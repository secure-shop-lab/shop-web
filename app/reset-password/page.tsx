import type { Metadata } from 'next';
import { isToken } from '@/lib/auth-errors';
import { ResetConfirmForm, ResetRequestForm } from './reset-forms';

export const metadata: Metadata = { title: 'Reset your password', robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  if (token === undefined) return <ResetRequestForm />;
  return <ResetConfirmForm token={typeof token === 'string' && isToken(token) ? token : null} />;
}
