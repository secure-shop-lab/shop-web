import assert from 'node:assert/strict';
import { it } from 'node:test';
import { formatGbp } from './money.ts';

it('formats pence as pounds sterling', () => {
  assert.equal(formatGbp(7499), '£74.99');
  assert.equal(formatGbp(0), '£0.00');
  assert.equal(formatGbp(123456), '£1,234.56');
});
