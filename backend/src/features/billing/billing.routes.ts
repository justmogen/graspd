import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.ts';
import * as ctrl from './billing.controller.ts';
import { handleWebhook } from './billing.webhook.ts';

const router = Router();

router.post('/initiate', requireAuth, ctrl.initiate);
router.post('/webhook', handleWebhook);
router.get('/status', requireAuth, ctrl.status);

export default router;
