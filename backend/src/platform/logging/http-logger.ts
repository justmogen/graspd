import type { Request, Response } from 'express';
import { pinoHttp } from 'pino-http';
import { logger } from './logger.ts';

export const requestLogger = pinoHttp<Request, Response>({
  logger,
  customLogLevel: (_req: Request, res: Response, err?: Error) => {
    if (err || res.statusCode >= 500) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  customProps: (req: Request) => ({
    requestId: req.requestId,
  }),
});
