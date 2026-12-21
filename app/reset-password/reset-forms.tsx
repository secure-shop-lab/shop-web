'use client';

import { type FormEvent, useState } from 'react';
import { Alert, AuthCard, Field, SubmitButton } from '@/components/form';
import { authApi } from '@/lib/auth-client';
import { type ApiError, describeError } from '@/lib/auth-errors';
import { useHideTokenFromUrl } from '@/lib/use-hide-token';

export function ResetRequestForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await authApi.requestReset(String(form.get('email')));
    setBusy(false);
    if (res.ok) setSent(true);
    else setError(res.error);
  }

  if (sent) {
    return (
      <AuthCard title="Check your email">
        <p className="text-stone-700">
          If an account uses that address, we have sent a link to reset the password. It works for 30 minutes.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Reset your password" intro="We'll email you a link to choose a new password.">
      <form onSubmit={onSubmit} noValidate>
        {error ? <Alert tone="error">{describeError(error)}</Alert> : null}
        <Field label="Email" name="email" type="email" autoComplete="email" required error={error?.fields?.email} />
        <SubmitButton busy={busy}>Send link</SubmitButton>
      </form>
    </AuthCard>
  );
}

export function ResetConfirmForm({ token }: { token: string | null }) {
  useHideTokenFromUrl();
  // Captured on first render, before the token is removed from the URL.
  const [held] = useState(token);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState(false);

  if (!held) {
    return (
      <AuthCard title="Reset your password">
        <Alert tone="error">This link is not valid.</Alert>
        <a href="/reset-password" className="underline">
          Request a new link
        </a>
      </AuthCard>
    );
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get('password'));
    if (password !== String(form.get('confirm'))) {
      setError({ status: 400, message: '', fields: { confirm: 'The passwords do not match' } });
      return;
    }
    setBusy(true);
    setError(null);
    const res = await authApi.confirmReset(held as string, password);
    setBusy(false);
    if (res.ok) setDone(true);
    else if (res.error.status === 400 && !res.error.fields) {
      setError({ ...res.error, message: 'This link has expired or has already been used.' });
    } else setError(res.error);
  }

  if (done) {
    return (
      <AuthCard title="Password changed">
        <p className="mb-4 text-stone-700">Your password is changed and you have been signed out everywhere.</p>
        <a href="/login" className="underline">
          Sign in
        </a>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password">
      <form onSubmit={onSubmit} noValidate>
        {error ? <Alert tone="error">{describeError(error)}</Alert> : null}
        <Field
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          hint="At least 12 characters."
          error={error?.fields?.password}
        />
        <Field
          label="Confirm new password"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          error={error?.fields?.confirm}
        />
        <SubmitButton busy={busy}>Change password</SubmitButton>
      </form>
    </AuthCard>
  );
}
