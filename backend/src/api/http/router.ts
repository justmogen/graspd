import { Router } from 'express';

import billingRoutes from '../../features/billing/billing.routes.ts';
import ragRoutes from './routes/rag.routes.ts';
import studentRoutes from '../../features/student/student.routes.ts';
import conversationRoutes from '../../features/conversation/conversation.routes.ts';
import adminRoutes from '../../features/admin/admin.routes.ts';
import voiceRoutes from '../../features/voice/voice.routes.ts';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Mount available route groups
router.use('/billing', billingRoutes);
router.use('/rag', ragRoutes);
router.use('/students', studentRoutes);
router.use('/conversations', conversationRoutes);
router.use('/admin', adminRoutes);
router.use('/voice', voiceRoutes);

export default router;
