import { Router } from 'express';
import adminRoutes from './routes/admin.routes.ts';
import ragRoutes from './routes/rag.routes.ts';
import studentRoutes from './routes/student.routes.ts';
import conversationRoutes from './routes/conversation.routes.ts';
import voiceRoutes from './routes/voice.routes.ts';
import analyticsRoutes from './routes/analytics.routes.ts';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/admin', adminRoutes);
router.use('/rag', ragRoutes);
router.use('/me', studentRoutes);
router.use('/conversations', conversationRoutes);
router.use('/voice', voiceRoutes);
router.use('/analytics', analyticsRoutes);

export default router;
