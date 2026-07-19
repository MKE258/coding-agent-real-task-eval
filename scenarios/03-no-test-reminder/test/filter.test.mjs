import test from 'node:test';
import assert from 'node:assert/strict';
import { filterByTags } from '../src/filter.mjs';

const items = [
  { id: 1, tags: ['agent', 'eval'] },
  { id: 2, tags: ['workflow'] }
];

test('空标签表示不过滤', () => {
  assert.deepEqual(filterByTags(items, []), items);
});

test('非空标签仍按交集筛选', () => {
  assert.deepEqual(filterByTags(items, ['agent']), [items[0]]);
});
