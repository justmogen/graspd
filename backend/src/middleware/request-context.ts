import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const REQUEST_ID_HEADER = 'x-request-id';
const MAX_REQUEST_ID_LEN = 128;

function coerceRequestId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > MAX_REQUEST_ID_LEN) return null;
  return trimmed;
}

export function requestContext(req: Request, res: Response, next: NextFunction) {
  const incoming = coerceRequestId(req.header(REQUEST_ID_HEADER));
  const requestId = incoming ?? randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  next();
}
