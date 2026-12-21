'use client';

import { type FormEvent, useState } from 'react';
import { Alert, AuthCard, Field, SubmitButton } from '@/components/form';
import { authApi } from '@/lib/auth-client';
import { type ApiError, describeError } from '@/lib/auth-errors';

export function SignupForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await authApi.signup(String(form.get('email')), String(form.get('password')));
    setBusy(false);
    if (res.ok) setSent(true);
    else setError(res.error);
  }

  if (sent) {
    // Same message whether or not the address already has an account, so the
    // page cannot be used to find out who shops here.
    return (
      <AuthCard title="Check your email">
        <p className="text-stone-700">
          If the details are valid, we have sent you a link to confirm your email address. It works for 24 hours.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Create an account"
      intro={
        <>
          Already have one?{' '}
          <a href="/login" className="underline">
            Sign in
          </a>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate>
        {error ? <Alert tone="error">{describeError(error)}</Alert> : null}
        <Field label="Email" name="email" type="email" autoComplete="email" required error={error?.fields?.email} />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          hint="At least 12 characters. A few unrelated words work well."
          error={error?.fields?.password}
        />
        <SubmitButton busy={busy}>Create account</SubmitButton>
      </form>
    </AuthCard>
  );
}
