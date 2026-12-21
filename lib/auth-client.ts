// Browser-side client for /api/auth/*. The gateway serves the web app and the
// API on one origin, so the session cookie (__Host-sid, HttpOnly) is sent
// automatically and is never visible to this code.
import { type ApiError, parseApiError } from './auth-errors';

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export interface Me {
  id: string;
  email: string;
  role: 'customer' | 'staff' | 'admin';
  emailVerified: boolean;
  mfa: { enabled: boolean; satisfied: boolean };
}

let csrfToken: Promise<string> | null = null;

// Double-submit token: the API sets a __Host-csrf cookie and returns the same
// value, which we echo in a header. Another site can read neither.
function getCsrfToken(refresh = false): Promise<string> {
  if (refresh || !csrfToken) {
    csrfToken = fetch('/api/auth/csrf', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('csrf'))))
      .then((b: { csrfToken: string }) => b.csrfToken);
    csrfToken.catch(() => {
      csrfToken = null;
    });
  }
  return csrfToken;
}

async function send<T>(method: string, path: string, body?: unknown, retried = false): Promise<ApiResult<T>> {
  try {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (method !== 'GET') headers['x-csrf-token'] = await getCsrfToken();
    if (body !== undefined) headers['content-type'] = 'application/json';
    const res = await fetch(`/api/${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data: unknown = res.status === 204 ? null : await res.json().catch(() => null);
    if (res.ok) return { ok: true, data: data as T };
    const error = parseApiError(res.status, data);
    // The CSRF cookie may have expired with the browser session: fetch a new
    // token once and retry. Only for that exact failure, never for auth errors.
    if (!retried && res.status === 403 && error.message === 'Missing or invalid CSRF token') {
      await getCsrfToken(true);
      return send(method, path, body, true);
    }
    return { ok: false, error };
  } catch {
    return { ok: false, error: { status: 0, message: '' } };
  }
}

export const authApi = {
  signup: (email: string, password: string) => send<{ message: string }>('POST', 'auth/signup', { email, password }),
  verifyEmail: (token: string) => send<{ message: string }>('POST', 'auth/verify-email', { token }),
  login: (body: { email: string; password: string; totp?: string; recoveryCode?: string }) =>
    send<{ role: Me['role']; mfaSetupRequired: boolean }>('POST', 'auth/login', body),
  logout: () => send<null>('POST', 'auth/logout'),
  logoutAll: () => send<{ sessionsEnded: number }>('POST', 'auth/logout-all'),
  me: () => send<Me>('GET', 'auth/me'),
  requestReset: (email: string) => send<{ message: string }>('POST', 'auth/password-reset/request', { email }),
  confirmReset: (token: string, password: string) =>
    send<{ message: string }>('POST', 'auth/password-reset/confirm', { token, password }),
  startTotp: () => send<{ secret: string; otpauthUri: string }>('POST', 'auth/2fa/setup'),
  enableTotp: (code: string) => send<{ recoveryCodes: string[] }>('POST', 'auth/2fa/enable', { code }),
};
