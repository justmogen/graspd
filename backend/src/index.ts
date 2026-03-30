/**
 * index.ts — Express server entry point for Graspd backend.
 */

import 'dotenv/config';
import { env } from './env.ts'; // Validates environment variables before anything else boots

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import * as http from 'http';
import type { Server as HTTPServer } from 'http';
import apiRouter from './api/http/router.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { pool } from './db/client.ts';
import { initWebsocket } from './features/billing/billing.websocket.ts'; // ✅ NEW
import { requestContext } from './middleware/request-context.ts';
import { requestTimeout } from './middleware/request-timeout.ts';
import { initSentry } from './platform/observability/sentry.ts';
import { posthog } from './platform/observability/posthog.ts';
initSentry();

const app = express();
const PORT = env.PORT;

app.use(helmet());

// ─── Create HTTP server (IMPORTANT) ───────────────────────────────
const server: HTTPServer = http.createServer(app); // ✅ CHANGED

// ─── Init WebSocket ───────────────────────────────────────────────
initWebsocket(server); // ✅ NEW

// ─── CORS Setup ───────────────────────────────────────────────────

const configuredOrigins = env.FRONTEND_URL
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const defaultDevOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
const allowedOrigins = env.NODE_ENV === 'production' && configuredOrigins.length > 0 
  ? configuredOrigins 
  : [...configuredOrigins, ...defaultDevOrigins];

app.disable('x-powered-by');
if (env.NODE_ENV === 'production') {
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

app.use(requestContext);
app.use(requestTimeout(env.REQUEST_TIMEOUT_MS));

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
    if (pool && typeof pool.end === 'function') {
      await pool.end();
    }
    await posthog.shutdown();
  } catch (err) {
    console.error('[server] Error during graceful shutdown:', err);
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
  if (env.NODE_ENV === 'production') process.exit(1);
});

// ─── Start ───────────────────────────────────────────────────────

server.listen(PORT, () => {
  // ✅ CHANGED
  console.log(`Server running on port ${PORT}`);
});

export default app;
