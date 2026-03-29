/**
 * index.ts — Express server entry point for Graspd backend.
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import * as http from 'http';
import type { Server as HTTPServer } from 'http';
import apiRouter from './api/http/router.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { pool } from './db/client.ts';
import { initWebsocket } from './features/billing/billing.websocket.ts'; // ✅ NEW

const app = express();
const PORT = parseInt(process.env.PORT ?? '8080', 10);

// ─── Create HTTP server (IMPORTANT) ───────────────────────────────
const server: HTTPServer = http.createServer(app); // ✅ CHANGED

// ─── Init WebSocket ───────────────────────────────────────────────
initWebsocket(server); // ✅ NEW

// ─── CORS Setup ───────────────────────────────────────────────────

const configuredOrigins = (process.env.FRONTEND_URL ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const defaultDevOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
const allowedOrigins = configuredOrigins.length > 0 ? configuredOrigins : defaultDevOrigins;

app.disable('x-powered-by');
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// ─── Global middleware ────────────────────────────────────────────

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error('CORS origin not allowed'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
  }),
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ─── Routes ───────────────────────────────────────────────────────

app.use('/api', apiRouter);

// ─── Error handling ───────────────────────────────────────────────

app.use(errorHandler);

// ─── Graceful shutdown ────────────────────────────────────────────

async function shutdown() {
  server.close(); // ✅ updated

  try {
    await pool.end();
  } catch (err) {
    console.error('[server] Error draining DB pool:', err);
  }

  process.exit(0);
}

process.on('SIGTERM', () => void shutdown());
process.on('SIGINT', () => void shutdown());

process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[server] Uncaught exception:', err);
  if (process.env.NODE_ENV === 'production') process.exit(1);
});

// ─── Start ───────────────────────────────────────────────────────

server.listen(PORT, () => {
  // ✅ CHANGED
  console.log(`Server running on port ${PORT}`);
});

export default app;
