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
import apiRouter from './api/http/router.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { pool } from './db/client.ts';

const app = express();
const PORT = parseInt(process.env.PORT ?? '8080', 10);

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

// ─── Global middleware ────────────────────────────────────────────────────────

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients and same-origin server-to-server calls.
      if (!origin) {
        callback(null, true);
        return;
      }

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('CORS origin not allowed'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    exposedHeaders: [
      'X-Graspd-Conversation-Id',
      'X-Graspd-Intent',
      'X-Graspd-Chunks',
      'X-Graspd-Context-Mode',
      'X-Graspd-Intent-Confidence',
      'X-Graspd-Rewritten',
      'X-Graspd-Latency-Retrieval',
    ],
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ─── Routes ───────────────────────────────────────────────────────────────────

app.use('/api', apiRouter);

// ─── Error handling ───────────────────────────────────────────────────────────

app.use(errorHandler);

// ─── Graceful shutdown ────────────────────────────────────────────────────────

async function shutdown() {
  server?.close();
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

// ─── Start ────────────────────────────────────────────────────────────────────

const server = app.listen(PORT);

export default app;
