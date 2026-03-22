/**
 * db/client.ts
 *
 * Single Drizzle ORM instance shared across the entire backend.
 * Uses the `pg` pool (node-postgres) with the DATABASE_URL from environment.
 *
 * The pool is kept alive for the lifetime of the process — suitable for
 * both the Express HTTP server and CLI scripts like ingestPipeline.ts.
 */

import 'dotenv/config';
import dns from 'node:dns';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as contentSchema from './schema.ts';
import * as contentRelations from './schema.relations.ts';
import * as studentSchema from './student-profile.schema.ts';
import * as sessionSchema from './session.schema.ts';
import * as lessonPlanSchema from './lesson-plan.schema.ts';
import * as workspaceSchema from './workspace.schema.ts';

// Merge both domain schemas so Drizzle query builder knows all tables.
const schema = {
  ...contentSchema,
  ...contentRelations,
  ...studentSchema,
  ...sessionSchema,
  ...lessonPlanSchema,
  ...workspaceSchema,
};

if (!process.env.DATABASE_URL) {
  throw new Error('[db/] DATABASE_URL environment variable is not set.');
}

// Keep resolver behavior stable even when the process is not started with
// --dns-result-order=ipv4first.
dns.setDefaultResultOrder('ipv4first');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Supabase transaction-mode pooler (port 6543) has a global connection limit.
  // Keep our pool small to avoid exhausting it.
  max: 5,
  idleTimeoutMillis: 20_000,
  connectionTimeoutMillis: 10_000,
  // TCP keepalive prevents the Supabase pooler from dropping idle connections.
  keepAlive: true,
  keepAliveInitialDelayMillis: 10_000,
});

// Prevent uncaught pool errors from crashing the process.
// Idle connections that encounter errors emit on the pool — without this
// handler, Node treats them as unhandled and terminates.
pool.on('error', (err) => {
  console.error('[db/pool] Unexpected idle connection error:', err.message);
});

const db = drizzle(pool, { schema });

export { pool };
export default db;
