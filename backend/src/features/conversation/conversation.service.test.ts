import assert from 'node:assert/strict';
import test from 'node:test';
import { getTruncationIdsFromAnchor, isConversationBeforeCursor } from './conversation.service.ts';

void test('getTruncationIdsFromAnchor returns suffix from anchor id', () => {
  const ids = ['m1', 'm2', 'm3', 'm4'];

  const result = getTruncationIdsFromAnchor(ids, 'm3');

  assert.deepEqual(result, ['m3', 'm4']);
});

void test('getTruncationIdsFromAnchor returns all ids when anchor is first', () => {
  const ids = ['m1', 'm2'];

  const result = getTruncationIdsFromAnchor(ids, 'm1');

  assert.deepEqual(result, ['m1', 'm2']);
});

void test('getTruncationIdsFromAnchor returns empty array when anchor is missing', () => {
  const ids = ['m1', 'm2'];

  const result = getTruncationIdsFromAnchor(ids, 'missing');

  assert.deepEqual(result, []);
});

void test('isConversationBeforeCursor uses id tie-break when timestamps are equal', () => {
  const ts = new Date('2026-03-29T10:00:00.000Z');
  const row = { createdAt: ts, id: '00000000-0000-0000-0000-000000000001' };
  const cursor = { createdAt: ts, id: '00000000-0000-0000-0000-000000000002' };

  assert.equal(isConversationBeforeCursor(row, cursor), true);
  assert.equal(isConversationBeforeCursor(cursor, row), false);
});
