import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCsp, newNonce } from './csp.ts';

describe('buildCsp', () => {
  it('allows scripts only with the nonce in production', () => {
    const csp = buildCsp('abc', false);
    assert.match(csp, /script-src 'self' 'nonce-abc' 'strict-dynamic'(;|$)/);
    assert.doesNotMatch(csp, /unsafe-eval|unsafe-inline/);
  });

  it('blocks framing, plugins and foreign form targets', () => {
    const csp = buildCsp('abc', false);
    for (const d of ["frame-ancestors 'none'", "object-src 'none'", "form-action 'self'", "base-uri 'self'"]) {
      assert.ok(csp.includes(d), d);
    }
  });

  it('adds unsafe-eval only in development', () => {
    assert.match(buildCsp('abc', true), /'unsafe-eval'/);
  });
});

describe('newNonce', () => {
  it('is 128 bits of randomness and unique per call', () => {
    const a = newNonce();
    assert.equal(Buffer.from(a, 'base64').length, 16);
    assert.notEqual(a, newNonce());
  });
});
