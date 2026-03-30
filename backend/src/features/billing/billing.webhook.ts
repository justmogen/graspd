import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import db from '../../db/client.ts';
import { payments, subscriptions } from '../../db/schema.ts';
import { AppError } from '../../lib/AppError.ts';
import { logger } from '../../platform/logging/logger.ts';
import { env } from '../../env.ts';
import { eq } from 'drizzle-orm';
import { emitPaymentUpdate } from './billing.websocket.ts';
import { posthog } from '../../platform/observability/posthog.ts';

const WebhookBodySchema = z.object({
  state: z.string(),
  api_ref: z.string(),
  invoice_id: z.string().optional(),
});

/**
 * Verifies the HMAC-SHA256 signature sent by IntaSend in the
 * `X-IntaSend-Signature` header. Uses timing-safe comparison to
 * prevent timing attacks.
 *
 * Returns true if the signature matches, false otherwise.
 */
function verifyWebhookSignature(rawBody: string, signature: string, secret: string): boolean {
  try {
    const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
    const expectedBuf = Buffer.from(expected, 'hex');
    const actualBuf = Buffer.from(signature, 'hex');
    if (expectedBuf.length !== actualBuf.length) return false;
    return timingSafeEqual(expectedBuf, actualBuf);
  } catch {
    return false;
  }
}

export async function handleWebhook(req: Request, res: Response, next: NextFunction) {
  try {
    // ── Signature verification ─────────────────────────────────────────────
    const secret = env.INTASEND_WEBHOOK_SECRET;
    if (secret) {
      const signature = req.headers['x-intasend-signature'];
      const rawBody = JSON.stringify(req.body);

      if (typeof signature !== 'string' || !verifyWebhookSignature(rawBody, signature, secret)) {
        logger.warn('[billing/webhook] Rejected: invalid or missing signature');
        throw AppError.unauthorized('Invalid webhook signature.');
      }
    } else if (env.NODE_ENV === 'production') {
      // Webhook secret not configured in production — fail closed.
      logger.error('[billing/webhook] INTASEND_WEBHOOK_SECRET not set in production');
      throw new AppError(500, 'INTERNAL_ERROR', 'Webhook authentication is misconfigured.');
    }

    // ── Payload validation ─────────────────────────────────────────────────
    const parsed = WebhookBodySchema.safeParse(req.body);
    if (!parsed.success) {
      throw AppError.badRequest('Invalid webhook payload.');
    }

    const { state, api_ref, invoice_id } = parsed.data;

    // ── Update payment record ──────────────────────────────────────────────
    await db
      .update(payments)
      .set({ status: state, invoiceId: invoice_id })
      .where(eq(payments.reference, api_ref));

    // ── Activate / renew subscription on COMPLETE ──────────────────────────
    if (state === 'COMPLETE') {
      const payment = await db.query.payments.findFirst({
        where: eq(payments.reference, api_ref),
      });

      if (!payment) {
        throw AppError.notFound('Payment record not found for this webhook reference.');
      }

      const now = new Date();
      const existing = await db.query.subscriptions.findFirst({
        where: eq(subscriptions.userId, payment.userId),
      });

      if (existing) {
        // Renewal: extend endDate by 1 month from the later of now or current endDate.
        // This prevents expiry gaps if renewals arrive before the current period ends.
        const base = existing.endDate && existing.endDate > now ? existing.endDate : now;
        const newEnd = new Date(base);
        newEnd.setMonth(newEnd.getMonth() + 1);

        await db
          .update(subscriptions)
          .set({ status: 'active', endDate: newEnd })
          .where(eq(subscriptions.userId, payment.userId));
      } else {
        // New subscription
        const start = now;
        const end = new Date(now);
        end.setMonth(end.getMonth() + 1);

        await db.insert(subscriptions).values({
          userId: payment.userId,
          plan: payment.plan ?? 'basic',
          status: 'active',
          startDate: start,
          endDate: end,
        });
      }

      posthog.capture({
        distinctId: payment.userId,
        event: existing ? 'subscription_renewed' : 'subscription_activated',
        properties: {
          plan: payment.plan ?? 'basic',
          amount: payment.amount,
          reference: api_ref,
        },
      });
    }

    emitPaymentUpdate(api_ref, state);
    res.sendStatus(200);
  } catch (err) {
    logger.error({ err }, '[billing] Webhook handling error');
    next(err);
  }
}
