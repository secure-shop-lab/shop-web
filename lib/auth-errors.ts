// Pure helpers for the sign-in pages. No browser or server APIs, so they run
// under `node --test`.

export interface ApiError {
  status: number;
  code?: string;
  message: string;
  retryAfterSeconds?: number;
  fields?: Record<string, string>;
}

/** Turns an error response body from shop-api into an ApiError. */
export function parseApiError(status: number, body: unknown): ApiError {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  const error: ApiError = { status, message: typeof b.message === 'string' ? b.message : '' };
  if (typeof b.code === 'string') error.code = b.code;
  if (typeof b.retryAfterSeconds === 'number') error.retryAfterSeconds = b.retryAfterSeconds;
  if (Array.isArray(b.errors)) {
    const fields: Record<string, string> = {};
    for (const e of b.errors as { path?: unknown; message?: unknown }[]) {
      if (typeof e.path === 'string' && typeof e.message === 'string' && !(e.path in fields)) {
        fields[e.path] = e.message;
      }
    }
    error.fields = fields;
  }
  return error;
}

/**
 * A message that is safe to show. Server text is shown only for statuses where
 * shop-api writes it for people; anything else gets a generic message, so
 * internal details never reach the page.
 */
export function describeError(error: ApiError): string {
  if (error.status === 0) return 'Could not reach the shop. Check your connection and try again.';
  if (error.status === 429) {
    const s = error.retryAfterSeconds;
    if (s === undefined) return 'Too many attempts. Please wait and try again.';
    return `Too many attempts. Please try again in ${formatWait(s)}.`;
  }
  if (error.status === 400 && error.fields && Object.keys(error.fields).length > 0) {
    return 'Please check the highlighted fields.';
  }
  if ([400, 401, 403, 404, 409].includes(error.status) && error.message) return error.message;
  return 'Something went wrong. Please try again.';
}

export function formatWait(seconds: number): string {
  const s = Math.max(1, Math.ceil(seconds));
  if (s < 60) return `${s} second${s === 1 ? '' : 's'}`;
  const m = Math.ceil(s / 60);
  return `${m} minute${m === 1 ? '' : 's'}`;
}

/** Same shape shop-api accepts: 32 random bytes, base64url. */
export function isToken(value: string | null): value is string {
  return value !== null && /^[A-Za-z0-9_-]{43}$/.test(value);
}

/** Only same-site paths, so `?next=` cannot send people to another site. */
export function safeNextPath(value: string | null, fallback = '/account'): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback;
  return value;
}
