import assert from 'node:assert/strict';
import test from 'node:test';
import { EventEmitter } from 'node:events';
import type { Request, Response, NextFunction } from 'express';
import { requestTimeout } from './request-timeout.ts';
import { AppError } from '../lib/AppError.ts';

class MockResponse extends EventEmitter {
  headersSent = false;
}

void test('requestTimeout attaches request abort signal', () => {
  const middleware = requestTimeout(1000);
  const req = {} as Request;
  const res = new MockResponse() as unknown as Response;

  let called = false;
  const next: NextFunction = () => {
    called = true;
  };

  middleware(req, res, next);

  assert.equal(called, true);
  assert.ok(req.abortSignal);
  assert.equal(req.abortSignal?.aborted, false);

  (res as unknown as MockResponse).emit('finish');
});

void test('requestTimeout aborts signal when connection closes', async () => {
  const middleware = requestTimeout(1000);
  const req = {} as Request;
  const res = new MockResponse() as unknown as Response;

  const next: NextFunction = () => {};

  middleware(req, res, next);
  (res as unknown as MockResponse).emit('close');

  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.equal(req.abortSignal?.aborted, true);
});

void test('requestTimeout calls next with AppError on timeout and aborts signal', async () => {
  const middleware = requestTimeout(10);
  const req = {} as Request;
  const res = new MockResponse() as unknown as Response;

  let captured: unknown;
  const next: NextFunction = (err?: unknown) => {
    captured = err;
  };

  middleware(req, res, next);
  await new Promise((resolve) => setTimeout(resolve, 25));

  assert.ok(captured instanceof AppError);
  assert.equal(captured.status, 503);
  assert.equal(req.abortSignal?.aborted, true);
});
