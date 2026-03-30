import assert from 'node:assert/strict';
import test from 'node:test';
import { rerankChunks } from './reranker.ts';
import { AppError } from '../../lib/AppError.ts';

void test('rerankChunks fails fast with AppError when abort signal is already aborted', async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalled = false;

  globalThis.fetch = (() => {
    fetchCalled = true;
    return Promise.reject(new Error('fetch should not be called for pre-aborted signal'));
  }) as typeof fetch;

  const signalController = new AbortController();
  signalController.abort('pre-aborted');

  const previousApiKey = process.env.COHERE_API_KEY;
  process.env.COHERE_API_KEY = 'test-key';

  await assert.rejects(
    rerankChunks(
      'kinematics',
      [{ index: 0, text: 'A chunk about motion' }],
      1,
      signalController.signal,
    ),
    (error: unknown) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.status, 503);
      assert.equal(error.code, 'INTERNAL_ERROR');
      return true;
    },
  );

  assert.equal(fetchCalled, false);

  if (previousApiKey === undefined) {
    delete process.env.COHERE_API_KEY;
  } else {
    process.env.COHERE_API_KEY = previousApiKey;
  }
  globalThis.fetch = originalFetch;
});
