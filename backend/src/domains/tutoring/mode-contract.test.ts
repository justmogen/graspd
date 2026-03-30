import assert from 'node:assert/strict';
import test from 'node:test';
import { parseAskBody } from '../../api/http/controllers/rag.ask.schema.ts';
import { buildConversationCreateInput } from './tutoring.service.ts';

void test('parseAskBody defaults mode to deep_dive when omitted', () => {
  const parsed = parseAskBody({
    query: 'Help me understand fractions',
    grade: 7,
    contextMode: 'general',
    history: [],
  });

  assert.equal(parsed.mode, 'deep_dive');
});

void test('parseAskBody preserves explicit quickfire mode', () => {
  const parsed = parseAskBody({
    query: 'Quick question',
    grade: 8,
    mode: 'quickfire',
    contextMode: 'general',
    history: [],
  });

  assert.equal(parsed.mode, 'quickfire');
});

void test('buildConversationCreateInput propagates selected mode', () => {
  const createInput = buildConversationCreateInput({
    userId: 'user-1',
    mode: 'quickfire',
    subjectId: '11111111-1111-1111-1111-111111111111',
    grade: 9,
  });

  assert.equal(createInput.mode, 'quickfire');
  assert.equal(createInput.subjectId, '11111111-1111-1111-1111-111111111111');
  assert.equal(createInput.grade, 9);
});
