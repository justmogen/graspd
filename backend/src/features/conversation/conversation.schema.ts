import { z } from 'zod';

// ─── GET /api/sessions/:id/messages (URL param)
export const GetMessagesParamsSchema = z.object({
  id: z.string().uuid({ message: 'Session id must be a valid UUID.' }),
});

export type GetMessagesParams = z.infer<typeof GetMessagesParamsSchema>;
