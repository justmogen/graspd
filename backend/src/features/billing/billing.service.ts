import { randomUUID } from 'node:crypto';
import { eq, desc } from 'drizzle-orm';
import db from '../../db/client.ts';
import { payments } from '../../db/schema.ts';
import { AppError } from '../../lib/AppError.ts';
import { env } from '../../env.ts';
import { logger } from '../../platform/logging/logger.ts';
import { mpesaStkPush } from './billing.utils.ts';

export async function initiatePayment(data: {
  userId: string;
  amount: number;
  plan: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}) {
  const reference = `grasp_${randomUUID()}`;

  await db.insert(payments).values({
    userId: data.userId,
    amount: data.amount.toString(),
    status: 'PENDING',
    reference,
    plan: data.plan,
    phoneNumber: data.phone,
  });

  try {
    const resp = await mpesaStkPush({
      first_name: data.firstName,
      last_name: data.lastName,
      email: data.email,
      host: env.FRONTEND_URL,
      amount: data.amount,
      phone_number: data.phone,
      api_ref: reference,
    });

    return { reference, message: 'STK push sent', data: resp };
  } catch (err: unknown) {
    logger.error({ err, reference }, '[billing] STK push failed — marking FAILED');
    await db.update(payments).set({ status: 'FAILED' }).where(eq(payments.reference, reference));
    throw new AppError(500, 'INTERNAL_ERROR', 'Payment initiation failed. Please try again.');
  }
}

export async function getPaymentStatus(userId: string) {
  const payment = await db.query.payments.findFirst({
    where: eq(payments.userId, userId),
    orderBy: [desc(payments.createdAt)],
  });

  if (!payment) {
    throw AppError.notFound('No payment record found for your account.');
  }

  return { status: payment.status, reference: payment.reference };
}
