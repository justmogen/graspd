import type { Request, Response } from 'express';
import db from '../../db/client.js';
import { payments, subscriptions } from './billing.schema.js';
import { eq } from 'drizzle-orm';
import { emitPaymentUpdate } from './billing.websocket.js';

export const handleWebhook = async (req: Request, res: Response) => {
  try {
    // Validate body
    const rawBody: unknown = req.body;
    let body: { state?: string; api_ref?: string; invoice_id?: string } = {};
    if (
      typeof rawBody === 'object' &&
      rawBody !== null &&
      'state' in rawBody &&
      'api_ref' in rawBody
    ) {
      body = rawBody as { state?: string; api_ref?: string; invoice_id?: string };
    }
    const { state, api_ref, invoice_id } = body;
    if (!state || !api_ref) {
      return res.status(400).send('Missing required fields');
    }

    // Update payment
    await db
      .update(payments)
      .set({ status: state, invoiceId: invoice_id })
      .where(eq(payments.reference, api_ref));

    if (state === 'COMPLETE') {
      const paymentArr = (await db
        .select()
        .from(payments)
        .where(eq(payments.reference, api_ref))) as Array<typeof payments.$inferSelect>;
      const payment = paymentArr[0];
      if (!payment) {
        return res.status(404).send('Payment not found');
      }
      let existing: Array<typeof subscriptions.$inferSelect> = [];
      if (typeof payment.userId === 'string') {
        existing = (await db
          .select()
          .from(subscriptions)
          .where(eq(subscriptions.userId, payment.userId))) as Array<
          typeof subscriptions.$inferSelect
        >;
      }
      if (!existing.length) {
        const start = new Date();
        const end = new Date();
        end.setMonth(end.getMonth() + 1);

        await db.insert(subscriptions).values({
          userId: payment.userId,
          plan: payment.plan,
          status: 'active',
          startDate: start,
          endDate: end,
        });
      }
    }

    // 🚀 REAL-TIME EMIT
    emitPaymentUpdate(api_ref, state);

    res.sendStatus(200);
  } catch (err) {
    console.error('Webhook handling error:', err);
    res.sendStatus(500);
  }
};
