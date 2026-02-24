import { defineConfig } from 'drizzle-kit';
// import 'dotenv/config';

export default defineConfig({
  schema: './src/db/schema.ts', // Where we put the tables we wrote earlier
  out: './drizzle', // Where the migration history lives
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
});