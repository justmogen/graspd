import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().default(8080),

    // Required Core
    FRONTEND_URL: z.string().min(1, 'FRONTEND_URL must be set'),
    DATABASE_URL: z.string().url('DATABASE_URL must be a valid URL'),
    SUPABASE_URL: z.string().url('SUPABASE_URL must be a valid URL'),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, 'SUPABASE_SERVICE_ROLE_KEY must be set'),

    // Optional / Defaults
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60000),
    RATE_LIMIT_MAX: z.coerce.number().default(120),
    REQUEST_TIMEOUT_MS: z.coerce.number().default(30000),

    // Observability (Optional)
    SENTRY_DSN: z.string().optional(),
    SENTRY_RELEASE: z.string().optional(),
    SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0),
    POSTHOG_API_KEY: z.string().optional(),

    // AI Keys (Optional depending on usage layer, but usually one is needed)
    GROQ_API_KEY: z.string().optional(),
    COHERE_API_KEY: z.string().optional(),
    LLAMAPARSE_API_KEY: z.string().optional(),
    ELEVENLABS_API_KEY: z.string().optional(),

    // Billing Sandbox
    INTASEND_PUBLISHABLE_KEY: z.string().optional(),
    INTASEND_SECRET_KEY: z.string().optional(),

    // Billing Live
    INTASEND_LIVE_PUBLISHABLE_KEY: z.string().optional(),
    INTASEND_LIVE_SECRET_KEY: z.string().optional(),
    
    INTASEND_WEBHOOK_SECRET: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      if (!data.INTASEND_LIVE_PUBLISHABLE_KEY || !data.INTASEND_LIVE_SECRET_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'INTASEND_LIVE_PUBLISHABLE_KEY and INTASEND_LIVE_SECRET_KEY are required in production',
        });
      }
      if (!data.INTASEND_WEBHOOK_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'INTASEND_WEBHOOK_SECRET is required in production for webhook verification',
        });
      }
    } else {
      if (!data.INTASEND_PUBLISHABLE_KEY || !data.INTASEND_SECRET_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'INTASEND_PUBLISHABLE_KEY and INTASEND_SECRET_KEY are required in development/test',
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  for (const issue of parsed.error.issues) {
    if (issue.path.length > 0) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    } else {
      console.error(`  - ${issue.message}`);
    }
  }
  process.exit(1);
}

export const env = parsed.data;
