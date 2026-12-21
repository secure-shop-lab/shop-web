import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { describeError, formatWait, isToken, parseApiError, safeNextPath } from './auth-errors.ts';

describe('parseApiError', () => {
  it('keeps the code and wait time from shop-api', () => {
    const e = parseApiError(429, { message: 'Too many attempts.', retryAfterSeconds: 90 });
    assert.equal(e.retryAfterSeconds, 90);
    const m = parseApiError(401, { message: 'Enter the code', code: 'mfa_code_required' });
    assert.equal(m.code, 'mfa_code_required');
  });

  it('maps validation errors to the first message per field', () => {
    const e = parseApiError(400, {
      message: 'Validation failed',
      errors: [
        { path: 'password', message: 'Use at least 12 characters' },
        { path: 'password', message: 'second' },
      ],
    });
    assert.deepEqual(e.fields, { password: 'Use at least 12 characters' });
  });

  it('copes with a body that is not JSON', () => {
    assert.deepEqual(parseApiError(502, null), { status: 502, message: '' });
  });
});

describe('describeError', () => {
  it('never shows server text for 5xx', () => {
    assert.equal(describeError({ status: 500, message: 'stack trace here' }), 'Something went wrong. Please try again.');
  });

  it('shows the wait time for rate limits', () => {
    assert.equal(describeError({ status: 429, message: '', retryAfterSeconds: 120 }), 'Too many attempts. Please try again in 2 minutes.');
  });

  it('shows the generic login message as-is', () => {
    assert.equal(describeError({ status: 401, message: 'Email or password is incorrect' }), 'Email or password is incorrect');
  });
});

describe('formatWait', () => {
  it('rounds up to whole seconds or minutes', () => {
    assert.equal(formatWait(0.2), '1 second');
    assert.equal(formatWait(61), '2 minutes');
  });
});

describe('isToken', () => {
  it('accepts only 43 base64url characters', () => {
    assert.equal(isToken('a'.repeat(43)), true);
    assert.equal(isToken('a'.repeat(42)), false);
    assert.equal(isToken(`${'a'.repeat(42)}<`), false);
    assert.equal(isToken(null), false);
  });
});

describe('safeNextPath', () => {
  it('blocks redirects to other sites', () => {
    assert.equal(safeNextPath('//evil.example'), '/account');
    assert.equal(safeNextPath('https://evil.example'), '/account');
    assert.equal(safeNextPath('/\\evil.example'), '/account');
    assert.equal(safeNextPath('/account'), '/account');
  });
});
