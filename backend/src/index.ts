/**
 * index.ts — Express server entry point for Graspd backend.
 *
 * Start with:
 *   pnpm dev       (tsx watch — auto-reload)
 *   pnpm start     (compiled JS via tsc)
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import adminRoutes from './features/admin/admin.routes.ts';
import ragRoutes from './features/rag/rag.routes.ts';
import studentRoutes from './features/student/student.routes.ts';
import sessionRoutes from './features/session/session.routes.ts';
import conversationRoutes from './features/conversation/conversation.routes.ts';
import voiceRoutes from './features/voice/voice.routes.ts';
import lessonPlanRoutes from './features/lesson-plan/lesson-plan.routes.ts';
import workspaceRoutes from './features/workspace/workspace.routes.ts';
import quickfireRoutes from './features/quickfire/quickfire.routes.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { pool } from './db/client.ts';

const app = express();
const PORT = parseInt(process.env.PORT ?? '8080', 10);

// ─── Global middleware ────────────────────────────────────────────────────────

app.use(
  cors({
    origin: process.env.FRONTEND_URL ?? '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: [
      'X-Graspd-Session-Id',
      'X-Graspd-Intent',
      'X-Graspd-Chunks',
      'X-Graspd-Rewritten',
      'X-Graspd-Latency-Retrieval',
    ],
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Routes ───────────────────────────────────────────────────────────────────

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/admin', adminRoutes);
app.use('/api/rag', ragRoutes);
app.use('/api/me', studentRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/sessions', conversationRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/lesson-plans', lessonPlanRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/quickfire', quickfireRoutes);

// ─── Error handling ───────────────────────────────────────────────────────────

app.use(errorHandler);

// ─── Graceful shutdown ────────────────────────────────────────────────────────

async function shutdown(signal: string) {
  console.log(`[server] ${signal} received — shutting down…`);
  server?.close(() => console.log('[server] HTTP server closed.'));
  try {
    await pool.end();
    console.log('[server] DB pool drained.');
  } catch (err) {
    console.error('[server] Error draining DB pool:', err);
  }
  process.exit(0);
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[server] Uncaught exception:', err);
  if (process.env.NODE_ENV === 'production') process.exit(1);
});

// ─── Start ────────────────────────────────────────────────────────────────────

const server = app.listen(PORT, () => {
  console.log(`[server] Graspd backend → http://localhost:${PORT}`);
});

export default app;
