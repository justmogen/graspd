import db from '../../db/client.js';
import { payments } from './billing.schema.js';
import { v4 as uuidv4 } from 'uuid';
import { collection } from './billing.utils.js';
import { eq } from 'drizzle-orm';

export class BillingService {
  static async initiatePayment(data: {
    userId: string;
    amount: number;
    plan: string;
    firstName?: string | undefined;
    lastName?: string | undefined;
    email: string;
    phone: string;
  }) {
    const reference = `grasp_${uuidv4()}`;

    // Save payment in DB
    await db.insert(payments).values({
      userId: data.userId,
      amount: data.amount.toString(),
      status: 'PENDING',
      reference,
      plan: data.plan,
      phoneNumber: data.phone,
    });

    // 🔥 STK PUSH (REAL IMPLEMENTATION)
    try {
      const resp = collection.mpesaStkPush({
        first_name: data.firstName || 'User',
        last_name: data.lastName || 'Graspd',
        email: data.email,
        host: 'https://graspd.study',
        amount: data.amount,
        phone_number: data.phone,
        api_ref: reference,
      });

      return {
        reference,
        message: 'STK push sent',
        data: resp,
      };
    } catch (err) {
      console.error('STK Push Error:', err);
      // mark failed
      await db.update(payments).set({ status: 'FAILED' }).where(eq(payments.reference, reference));
      throw new Error('Failed to initiate STK push');
    }
  }
}
