import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../lib/AppError.ts';

const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;

export function requestTimeout(timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS) {
  return (req: Request, res: Response, next: NextFunction) => {
    let finished = false;
    const abortController = new AbortController();
    req.abortSignal = abortController.signal;

    const abortRequest = (reason: string) => {
      if (!abortController.signal.aborted) {
        abortController.abort(reason);
      }
    };

    const timer = setTimeout(() => {
      if (finished || res.headersSent) return;
      abortRequest('request_timeout');
      finished = true;
      next(new AppError(503, 'INTERNAL_ERROR', 'Request timed out. Please try again.'));
    }, timeoutMs);

    const cleanup = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
    };

    res.on('finish', cleanup);
    res.on('close', () => {
      abortRequest('connection_closed');
      cleanup();
    });

    next();
  };
}
