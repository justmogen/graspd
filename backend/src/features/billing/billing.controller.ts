import { type Response, type Request } from 'express';
import { BillingService } from './billing.service.js';

export class BillingController {
  static async initiate(
    req: Request & {
      auth?: {
        userId: string;
        email: string;
        role: 'admin' | 'student';
      };
    },
    res: Response,
  ) {
    try {
      // Use the custom Request type with auth context
      const { auth } = req;
      if (!auth?.userId || !auth.email) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      // Validate and extract required fields from body
      const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<
        string,
        unknown
      >;
      const {
        amount,
        plan,
        firstName,
        lastName,
        phone,
      }: {
        amount?: unknown;
        plan?: unknown;
        firstName?: unknown;
        lastName?: unknown;
        phone?: unknown;
      } = body;
      if (!amount || !plan || !firstName || !lastName || !phone) {
        return res.status(400).json({ message: 'Missing required fields' });
      }
      // Type guards for string fields
      const safePlan = typeof plan === 'string' ? plan : undefined;
      const safeFirstName = typeof firstName === 'string' ? firstName : undefined;
      const safeLastName = typeof lastName === 'string' ? lastName : undefined;
      const safePhone = typeof phone === 'string' ? phone : undefined;
      if (!safePlan || !safePhone) {
        return res.status(400).json({ message: 'Invalid plan or phone' });
      }
      const result = await BillingService.initiatePayment({
        userId: auth.userId,
        email: auth.email,
        amount: Number(amount),
        plan: safePlan,
        firstName: safeFirstName,
        lastName: safeLastName,
        phone: safePhone,
      });
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Internal server error';
      // Log error to server console
      console.error('BillingController.initiate error:', err);
      // Return error details for debugging (remove in production)
      res.status(500).json({ message, error: err });
    }
  }

  static async status(req: Request, res: Response) {
    try {
      const phone = typeof req.query.phone === 'string' ? req.query.phone : undefined;
      if (!phone) {
        return res.status(400).json({ message: 'Missing phone parameter' });
      }
      // Find the latest payment for this phone number
      const db = (await import('../../db/client.js')).default;
      const { payments } = await import('./billing.schema.js');
      const { desc, eq } = await import('drizzle-orm');
      const result = await db
        .select()
        .from(payments)
        .where(eq(payments.phoneNumber, phone))
        .orderBy(desc(payments.createdAt))
        .limit(1);
      const payment = result[0];
      if (!payment) {
        return res.status(404).json({ message: 'Payment not found' });
      }
      res.json({ status: payment.status, reference: payment.reference });
    } catch (err) {
      console.error('BillingController.status error:', err);
      res.status(500).json({ message: 'Internal server error', error: err });
    }
  }
}
