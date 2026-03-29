import { pgTable, text, timestamp, uuid, numeric } from 'drizzle-orm/pg-core';

export const payments = pgTable('payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id'),
  amount: numeric('amount'),
  status: text('status'),
  reference: text('reference').unique(),
  invoiceId: text('invoice_id'),
  plan: text('plan'),
  phoneNumber: text('phone_number'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id'),
  plan: text('plan'),
  status: text('status'),
  startDate: timestamp('start_date'),
  endDate: timestamp('end_date'),
  createdAt: timestamp('created_at').defaultNow(),
});
