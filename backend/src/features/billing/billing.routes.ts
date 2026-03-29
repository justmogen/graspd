import { Router, type RequestHandler } from 'express';
import { BillingController } from './billing.controller.js';
import { handleWebhook } from './billing.webhook.js';
import { requireAuth } from '../../middleware/requireAuth.ts';

const router = Router();

router.post('/initiate', requireAuth, (req, res) => BillingController.initiate(req, res));
router.post('/webhook', handleWebhook as RequestHandler);

// GET /status?phone=...
router.get('/status', (req, res) => BillingController.status(req, res));

export default router;
