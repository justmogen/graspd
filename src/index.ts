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
import adminRoutes from './features/admin/admin.routes.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = parseInt(process.env.PORT ?? '8080', 10);

// ─── Global middleware ───────────────────────────────────────────────────────

app.use(cors({
  origin: process.env.FRONTEND_URL ?? '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Routes ──────────────────────────────────────────────────────────────────

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/admin', adminRoutes);

// ─── Error handling ──────────────────────────────────────────────────────────

app.use(errorHandler);

// ─── Start ───────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`[server] Graspd backend → http://localhost:${PORT}`);
});

export default app;
