'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Alert, Field, SubmitButton } from '@/components/form';
import { authApi, type Me } from '@/lib/auth-client';
import { type ApiError, describeError } from '@/lib/auth-errors';

export function Account({ startTwoFactor }: { startTwoFactor: boolean }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void authApi.me().then((res) => {
      if (cancelled) return;
      if (res.ok) setMe(res.data);
      else if (res.error.status === 401) router.replace('/login?next=/account');
      else setError(res.error);
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function signOut(everywhere: boolean) {
    const res = everywhere ? await authApi.logoutAll() : await authApi.logout();
    if (!res.ok && res.error.status !== 401) {
      setError(res.error);
      return;
    }
    router.replace('/login');
    router.refresh();
  }

  if (error) return <Alert tone="error">{describeError(error)}</Alert>;
  if (!me) return <p className="text-stone-600">Loading…</p>;

  const staff = me.role !== 'customer';

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Your account</h1>
      {notice ? <Alert tone="success">{notice}</Alert> : null}

      <section className="rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="font-medium">Details</h2>
        <dl className="mt-3 grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
          <dt className="text-stone-500">Email</dt>
          <dd>{me.email}</dd>
          <dt className="text-stone-500">Email status</dt>
          <dd>{me.emailVerified ? 'Confirmed' : 'Not confirmed yet: check your inbox for the link'}</dd>
          {staff ? (
            <>
              <dt className="text-stone-500">Role</dt>
              <dd className="capitalize">{me.role}</dd>
            </>
          ) : null}
        </dl>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="font-medium">Two-step verification</h2>
        {me.mfa.enabled ? (
          <p className="mt-2 text-sm text-stone-700">On. You will be asked for a code from your authenticator app when you sign in.</p>
        ) : (
          <TwoFactorSetup
            required={staff}
            autoStart={startTwoFactor}
            onEnabled={() => {
              setMe({ ...me, mfa: { enabled: true, satisfied: true } });
              setNotice('Two-step verification is on. Other devices have been signed out.');
            }}
          />
        )}
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="font-medium">Sign out</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void signOut(false)}
            className="rounded-lg border border-stone-300 px-4 py-2 text-sm hover:bg-stone-100"
          >
            Sign out
          </button>
          <button
            type="button"
            onClick={() => void signOut(true)}
            className="rounded-lg border border-stone-300 px-4 py-2 text-sm hover:bg-stone-100"
          >
            Sign out on all devices
          </button>
        </div>
      </section>
    </div>
  );
}

function TwoFactorSetup({ required, autoStart, onEnabled }: { required: boolean; autoStart: boolean; onEnabled: () => void }) {
  const [setup, setSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    const res = await authApi.startTotp();
    setBusy(false);
    if (res.ok) setSetup(res.data);
    else setError(res.error);
  }

  // A ref, so React's development double-run cannot start two set-ups (the
  // second would replace the secret the page is showing).
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStart && !autoStarted.current) {
      autoStarted.current = true;
      void start();
    }
    // Once on load only (from /account?setup=2fa after a staff sign-in).
  }, []);

  async function enable(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get('code')).replace(/\s/g, '');
    setBusy(true);
    setError(null);
    const res = await authApi.enableTotp(code);
    setBusy(false);
    if (res.ok) {
      setSetup(null);
      setRecoveryCodes(res.data.recoveryCodes);
    } else if (res.error.fields) {
      setError({ ...res.error, fields: undefined, message: 'Enter the 6 digits shown in your app.' });
    } else {
      // "Start set-up again" means the 10 minutes ran out: go back a step.
      if (res.error.message === 'Start set-up again') setSetup(null);
      setError(res.error);
    }
  }

  if (recoveryCodes) {
    return (
      <div className="mt-3 text-sm">
        <Alert tone="info">
          Save these recovery codes somewhere safe, such as a password manager. Each one lets you sign in once if you lose
          your phone. They will not be shown again.
        </Alert>
        <ul className="grid grid-cols-2 gap-2 font-mono">
          {recoveryCodes.map((c) => (
            <li key={c} className="rounded bg-stone-100 px-2 py-1">
              {c}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => {
            setRecoveryCodes(null);
            onEnabled();
          }}
          className="mt-4 rounded-lg bg-stone-900 px-4 py-2 font-medium text-white hover:bg-stone-700"
        >
          I have saved my codes
        </button>
      </div>
    );
  }

  if (setup) {
    return (
      <form onSubmit={enable} noValidate className="mt-3 text-sm">
        {error ? <Alert tone="error">{describeError(error)}</Alert> : null}
        <ol className="mb-4 list-decimal space-y-2 pl-5 text-stone-700">
          <li>Open an authenticator app on your phone and choose to add an account.</li>
          <li>
            Enter this key by hand:{' '}
            <code className="rounded bg-stone-100 px-1 font-mono break-all">{setup.secret.replace(/(.{4})/g, '$1 ').trim()}</code>
            <br />
            or, on this device, open the{' '}
            <a href={setup.otpauthUri} className="underline">
              set-up link
            </a>
            .
          </li>
          <li>Enter the 6-digit code the app shows. The set-up expires after 10 minutes.</li>
        </ol>
        <Field label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus />
        <SubmitButton busy={busy}>Turn on</SubmitButton>
      </form>
    );
  }

  return (
    <div className="mt-2 text-sm">
      {error ? <Alert tone="error">{describeError(error)}</Alert> : null}
      {required ? (
        <Alert tone="info">Staff accounts must turn on two-step verification before using admin tools.</Alert>
      ) : (
        <p className="mb-3 text-stone-700">Add a second step to sign-in using an authenticator app.</p>
      )}
      <button
        type="button"
        onClick={() => void start()}
        disabled={busy}
        className="rounded-lg bg-stone-900 px-4 py-2 font-medium text-white hover:bg-stone-700 disabled:opacity-60"
      >
        {busy ? 'Please wait…' : 'Set up two-step verification'}
      </button>
    </div>
  );
}
