import type { Conversation, ConversationMessage } from './conversation-api';

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function isIsoString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value);
}

function runTests(): void {
  // Conversation DTO contract
  const conv: Conversation = {
    id: 'c1',
    userId: 'u1',
    mode: 'deep_dive',
    grade: 7,
    subjectId: 's1',
    topicId: 't1',
    title: 'Test',
    endedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  assert(typeof conv.id === 'string', 'id should be string');
  assert(typeof conv.userId === 'string', 'userId should be string');
  assert(typeof conv.createdAt === 'string' && isIsoString(conv.createdAt), 'createdAt should be ISO string');
  assert(typeof conv.updatedAt === 'string' && isIsoString(conv.updatedAt), 'updatedAt should be ISO string');
  assert(conv.endedAt === null || isIsoString(conv.endedAt), 'endedAt should be null or ISO string');

  // ConversationMessage DTO contract
  const msg: ConversationMessage = {
    id: 'm1',
    conversationId: 'c1',
    role: 'assistant',
    content: 'Hello',
    metadata: null,
    parsedContent: null,
    createdAt: new Date().toISOString(),
  };
  assert(typeof msg.id === 'string', 'msg.id should be string');
  assert(typeof msg.conversationId === 'string', 'msg.conversationId should be string');
  assert(typeof msg.createdAt === 'string' && isIsoString(msg.createdAt), 'msg.createdAt should be ISO string');
}

runTests();
