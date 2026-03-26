import { z } from 'zod';

const MAX_PAYLOAD_SIZE = 6000;

const JsonValue: z.ZodType<unknown> = z.lazy(() =>
  z.union([z.string(), z.number(), z.boolean(), z.null(), z.array(JsonValue), z.record(JsonValue)]),
);

const AnalyticsEventSchema = z
  .object({
    clientEventId: z.string().min(8).max(80),
    name: z
      .string()
      .min(3)
      .max(80)
      .regex(/^[a-z0-9_.-]+$/i),
    category: z.enum(['quiz', 'diagram', 'chat', 'interaction']),
    conversationId: z.string().uuid().optional(),
    subjectId: z.string().uuid().optional(),
    grade: z.number().int().min(4).max(10).optional(),
    occurredAt: z.string().datetime().optional(),
    payload: z.record(JsonValue).optional().default({}),
  })
  .superRefine((value, ctx) => {
    const payloadSize = JSON.stringify(value.payload ?? {}).length;
    if (payloadSize > MAX_PAYLOAD_SIZE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `payload exceeds ${MAX_PAYLOAD_SIZE} characters`,
        path: ['payload'],
      });
    }
  });

export const AnalyticsIngestSchema = z.object({
  events: z.array(AnalyticsEventSchema).min(1).max(50),
});

export type AnalyticsIngestInput = z.infer<typeof AnalyticsIngestSchema>;
