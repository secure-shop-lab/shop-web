'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { Alert, AuthCard, Field, SubmitButton } from '@/components/form';
import { authApi } from '@/lib/auth-client';
import { type ApiError, describeError } from '@/lib/auth-errors';

type Step = 'password' | 'totp' | 'recovery';

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>('password');
  // Kept in memory only for the second step, never stored.
  const [credentials, setCredentials] = useState<{ email: string; password: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const creds = credentials ?? { email: String(form.get('email')), password: String(form.get('password')) };
    const body: Parameters<typeof authApi.login>[0] = { ...creds };
    if (step === 'totp') body.totp = String(form.get('totp')).replace(/\s/g, '');
    if (step === 'recovery') body.recoveryCode = String(form.get('recoveryCode')).trim().toUpperCase();

    setBusy(true);
    setError(null);
    const res = await authApi.login(body);
    setBusy(false);

    if (res.ok) {
      setCredentials(null);
      router.replace(res.data.mfaSetupRequired ? '/account?setup=2fa' : next);
      router.refresh();
      return;
    }
    if (res.error.code === 'mfa_code_required') {
      setCredentials(creds);
      setStep('totp');
      return;
    }
    if (step !== 'password' && res.error.status === 401) {
      // Wrong code: stay on this step; a wrong password goes back to the start.
      setError({ ...res.error, message: 'That code did not work. Try again.' });
      return;
    }
    setCredentials(null);
    setStep('password');
    setError(res.error);
  }

  function restart() {
    setCredentials(null);
    setStep('password');
    setError(null);
  }

  return (
    <AuthCard
      title={step === 'password' ? 'Sign in' : 'Two-step verification'}
      intro={
        step === 'password' ? (
          <>
            New here?{' '}
            <a href="/signup" className="underline">
              Create an account
            </a>
          </>
        ) : step === 'totp' ? (
          'Enter the 6-digit code from your authenticator app.'
        ) : (
          'Enter one of the recovery codes you saved. Each code works once.'
        )
      }
    >
      <form onSubmit={onSubmit} noValidate key={step}>
        {error ? <Alert tone="error">{describeError(error)}</Alert> : null}
        {step === 'password' ? (
          <>
            <Field label="Email" name="email" type="email" autoComplete="username" required />
            <Field label="Password" name="password" type="password" autoComplete="current-password" required />
            <SubmitButton busy={busy}>Sign in</SubmitButton>
            <p className="mt-4 text-sm">
              <a href="/reset-password" className="underline">
                Forgotten your password?
              </a>
            </p>
          </>
        ) : step === 'totp' ? (
          <>
            <Field
              label="Code"
              name="totp"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]*"
              maxLength={7}
              required
              autoFocus
            />
            <SubmitButton busy={busy}>Verify</SubmitButton>
            <p className="mt-4 flex justify-between text-sm">
              <button type="button" className="underline" onClick={() => setStep('recovery')}>
                Use a recovery code
              </button>
              <button type="button" className="underline" onClick={restart}>
                Start again
              </button>
            </p>
          </>
        ) : (
          <>
            <Field label="Recovery code" name="recoveryCode" autoComplete="off" spellCheck={false} maxLength={11} required autoFocus />
            <SubmitButton busy={busy}>Verify</SubmitButton>
            <p className="mt-4 flex justify-between text-sm">
              <button type="button" className="underline" onClick={() => setStep('totp')}>
                Use my authenticator app
              </button>
              <button type="button" className="underline" onClick={restart}>
                Start again
              </button>
            </p>
          </>
        )}
      </form>
    </AuthCard>
  );
}
