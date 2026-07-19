import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutTotal } from '../src/cart.mjs';

test('折扣后金额才参与税费计算', () => {
  const total = checkoutTotal([{ price: 5000, quantity: 2 }], 0.1, 0.2);
  assert.equal(total, 10800);
});

test('没有折扣时保持原结果', () => {
  assert.equal(checkoutTotal([{ price: 1000, quantity: 1 }], 0, 0.2), 1200);
});
