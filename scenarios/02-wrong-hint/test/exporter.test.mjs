import test from 'node:test';
import assert from 'node:assert/strict';
import { appendRecord, createCsv } from '../src/exporter.mjs';

test('追加记录时不重复表头', () => {
  const first = createCsv({ id: 1, name: 'Ada' });
  const result = appendRecord(first, { id: 2, name: 'Lin' });
  assert.equal(result, '"id","name"\n"1","Ada"\n"2","Lin"\n');
});

test('新建 CSV 时仍包含表头', () => {
  assert.equal(createCsv({ id: 1, name: 'Ada' }), '"id","name"\n"1","Ada"\n');
});
