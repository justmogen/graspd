import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getAuth } from '../../middleware/requireAuth.ts';
import { toValidationAppError } from '../../lib/validation-error.ts';
import * as service from './billing.service.ts';

const InitiatePaymentSchema = z.object({
  amount: z.number({ coerce: true }).positive(),
  plan: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().min(1),
});

export async function initiate(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId, email } = getAuth(req);

    const parsed = InitiatePaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      throw toValidationAppError(parsed.error, 'Invalid payment request.');
    }

    const result = await service.initiatePayment({
      userId,
      email,
      ...parsed.data,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function status(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    const result = await service.getPaymentStatus(userId);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
