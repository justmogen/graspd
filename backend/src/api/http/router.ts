import { Router } from 'express';

// import adminRoutes from './routes/admin.routes.ts';
// import ragRoutes from './routes/rag.routes.ts';
import studentRoutes from './routes/student.routes.ts';
// import conversationRoutes from './routes/conversation.routes.ts';
// import voiceRoutes from './routes/voice.routes.ts';
import billingRoutes from './routes/billing.routes.ts';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Mount /api/me endpoints (GET, POST, PATCH, DELETE)
router.use('/me', studentRoutes);

router.use('/billing', billingRoutes);

export default router;
