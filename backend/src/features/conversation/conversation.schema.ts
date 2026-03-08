/**
 * conversation.schema.ts — Zod validation for /api/sessions/:id/messages.
 *
 * The only external input for the conversation feature is the session UUID
 * that arrives as a URL path param. Validating it here:
 *   - Returns a clean 400 before the DB is ever touched if the id is malformed.
 *   - Keeps the same validation pattern used by session.schema.ts.
 */

import { z } from 'zod';

// ─── GET /api/sessions/:id/messages (URL param) ───────────────────────────────

export const GetMessagesParamsSchema = z.object({
  id: z.string().uuid({ message: 'Session id must be a valid UUID.' }),
});

export type GetMessagesParams = z.infer<typeof GetMessagesParamsSchema>;
