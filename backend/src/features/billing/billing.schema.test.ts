import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';

// We replicate the schemas here for fast, pure unit testing 
// without needing Drizzle/Express in the test environment
const InitiatePaymentSchema = z.object({
  amount: z.number({ coerce: true }).positive(),
  plan: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().min(1),
});

const WebhookBodySchema = z.object({
  state: z.string(),
  api_ref: z.string(),
  invoice_id: z.string().optional(),
});

void test('InitiatePaymentSchema accepts valid payload', () => {
  const payload = {
    amount: 500,
    plan: 'premium',
    firstName: 'John',
    lastName: 'Doe',
    phone: '254700000000',
  };

  const result = InitiatePaymentSchema.safeParse(payload);
  assert.equal(result.success, true);
});

void test('InitiatePaymentSchema coerces string amount to number', () => {
  const payload = {
    amount: '500', // HTTP bodies usually send this as string
    plan: 'premium',
    firstName: 'John',
    lastName: 'Doe',
    phone: '254700000000',
  };

  const result = InitiatePaymentSchema.safeParse(payload);
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.amount, 500); 
    assert.equal(typeof result.data.amount, 'number');
  }
});

void test('InitiatePaymentSchema rejects negative amount', () => {
  const payload = {
    amount: -50,
    plan: 'premium',
    firstName: 'John',
    lastName: 'Doe',
    phone: '254700000000',
  };

  const result = InitiatePaymentSchema.safeParse(payload);
  assert.equal(result.success, false);
});

void test('InitiatePaymentSchema rejects missing fields', () => {
  const result = InitiatePaymentSchema.safeParse({ amount: 500 });
  assert.equal(result.success, false);
});

void test('WebhookBodySchema accepts valid payload', () => {
  const result = WebhookBodySchema.safeParse({
    state: 'COMPLETE',
    api_ref: 'grasp_123',
    invoice_id: 'inv_abc',
  });
  
  assert.equal(result.success, true);
});

void test('WebhookBodySchema accepts missing invoice_id', () => {
  const result = WebhookBodySchema.safeParse({
    state: 'PENDING',
    api_ref: 'grasp_123',
  });
  
  assert.equal(result.success, true);
});
