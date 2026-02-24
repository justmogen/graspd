/**
 * client.ts
 *
 * Single Drizzle ORM client instance shared across the entire backend.
 * Uses the `pg` pool (node-postgres) with the DATABASE_URL from environment.
 *
 * The pool is kept alive for the lifetime of the process — suitable for
 * both the Express HTTP server and CLI scripts like ingestPipeline.ts.
 */

import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.js';

if (!process.env.DATABASE_URL) {
  throw new Error('[db/client] DATABASE_URL environment variable is not set.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Keep connections alive for long-running ingest processes
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

const db = drizzle(pool, { schema });

export default db;
