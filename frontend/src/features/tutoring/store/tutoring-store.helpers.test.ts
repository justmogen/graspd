import {
  buildConversationCreationKey,
  isAbortLikeError,
  isActiveRequest,
  nextStreamRequestId,
} from './tutoring-store.helpers';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

function runTests(): void {
  const keyA = buildConversationCreationKey('deep_dive', 'subject-1', 'topic-1');
  const keyB = buildConversationCreationKey('deep_dive', 'subject-1', 'topic-1');
  assert(keyA === keyB, 'creation key should be stable for same tuple');

  const key = buildConversationCreationKey('quickfire', 'subject-2', null);
  assert(key === 'quickfire:subject-2:none', 'creation key should use none sentinel for null topic');

  assert(isActiveRequest('stream-1', 'stream-1') === true, 'active request id should match');
  assert(isActiveRequest('stream-1', 'stream-2') === false, 'different request id should not match');
  assert(isActiveRequest(null, 'stream-2') === false, 'null active request should not match');

  assert(isAbortLikeError(new DOMException('Aborted', 'AbortError')) === true, 'AbortError should be treated as cancel');
  assert(isAbortLikeError({ name: 'CanceledError' }) === true, 'axios canceled error should be treated as cancel');
  assert(isAbortLikeError({ code: 'ERR_CANCELED' }) === true, 'axios cancel code should be treated as cancel');
  assert(isAbortLikeError(new Error('boom')) === false, 'non-cancel errors should not be treated as cancel');

  const id = nextStreamRequestId();
  assert(id.startsWith('stream-') === true, 'request id should start with stream-');
}

runTests();
