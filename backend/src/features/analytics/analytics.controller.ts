import type { Request, Response, NextFunction } from 'express';

import { getAuth } from '../../middleware/requireAuth.ts';
import { sendValidationError } from '../../lib/validation-error.ts';
import { AnalyticsIngestSchema } from './analytics.schema.ts';
import { saveAnalyticsEvents } from './analytics.service.ts';

export async function ingest(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = AnalyticsIngestSchema.safeParse(req.body);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid analytics payload');
      return;
    }

    const { userId } = getAuth(req);
    const result = await saveAnalyticsEvents({ userId, events: parsed.data.events });

    res.status(202).json({
      accepted: result.accepted,
      received: parsed.data.events.length,
    });
  } catch (err) {
    next(err);
  }
}
