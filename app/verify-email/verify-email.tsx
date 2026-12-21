'use client';

import { useState } from 'react';
import { Alert, AuthCard, SubmitButton } from '@/components/form';
import { authApi } from '@/lib/auth-client';
import { type ApiError, describeError } from '@/lib/auth-errors';
import { useHideTokenFromUrl } from '@/lib/use-hide-token';

export function VerifyEmail({ token }: { token: string | null }) {
  useHideTokenFromUrl();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState(false);
  // Captured on first render, before the token is removed from the URL.
  const [held] = useState(token);

  if (!held) {
    return (
      <AuthCard title="Confirm your email">
        <Alert tone="error">This link is not valid. Use the most recent link we sent you.</Alert>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard title="Email confirmed">
        <p className="mb-4 text-stone-700">Thanks. Your email address is confirmed.</p>
        <a href="/login" className="underline">
          Sign in
        </a>
      </AuthCard>
    );
  }

  // A button, not an automatic request: link checkers in mail systems open
  // links, and should not be able to use up the token.
  async function confirm() {
    setBusy(true);
    setError(null);
    const res = await authApi.verifyEmail(held as string);
    setBusy(false);
    if (res.ok) setDone(true);
    else setError(res.error.status === 400 ? { ...res.error, message: 'This link has expired or has already been used.' } : res.error);
  }

  return (
    <AuthCard title="Confirm your email" intro="Press the button to confirm this email address.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void confirm();
        }}
      >
        {error ? <Alert tone="error">{describeError(error)}</Alert> : null}
        <SubmitButton busy={busy}>Confirm email</SubmitButton>
      </form>
    </AuthCard>
  );
}
