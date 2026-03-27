import { z } from 'zod';

export const ConversationIdParamsSchema = z.object({
  id: z.string().uuid({ message: 'Conversation id must be a valid UUID.' }),
});

export const CreateConversationSchema = z.object({
  mode: z.enum(['deep_dive', 'quickfire']).default('deep_dive'),
  subjectId: z.string().uuid({ message: 'subjectId must be a valid UUID.' }),
  topicId: z.string().uuid({ message: 'topicId must be a valid UUID.' }).optional(),
  title: z.string().trim().min(1).max(200).optional(),
});

export const ListConversationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().uuid().optional(),
});

export const GetMessagesParamsSchema = z.object({
  id: z.string().uuid({ message: 'Conversation id must be a valid UUID.' }),
});

export const TruncateMessagesQuerySchema = z.object({
  from: z.string().uuid({ message: 'from must be a valid message UUID.' }),
});

export type ConversationIdParams = z.infer<typeof ConversationIdParamsSchema>;
export type CreateConversationInput = z.infer<typeof CreateConversationSchema>;
export type ListConversationsQuery = z.infer<typeof ListConversationsQuerySchema>;
export type GetMessagesParams = z.infer<typeof GetMessagesParamsSchema>;
export type TruncateMessagesQuery = z.infer<typeof TruncateMessagesQuerySchema>;
