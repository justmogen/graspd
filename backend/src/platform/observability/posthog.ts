import { PostHog } from 'posthog-node';
import { env } from '../../env.ts';
import { logger } from '../logging/logger.ts';

// Only instantiate real PostHog if the API key is present.
// Otherwise, mock the methods so local dev doesn't crash or complain.
let client: PostHog | null = null;

if (env.POSTHOG_API_KEY) {
  client = new PostHog(env.POSTHOG_API_KEY, {
    host: 'https://eu.posthog.com', // Assume EU given typical privacy mandates, otherwise can be configured
  });
}

export const posthog = {
  capture: (options: { distinctId: string; event: string; properties?: Record<string, unknown> }) => {
    if (client) {
      client.capture(options);
    } else {
      logger.debug({ event: options.event, distinctId: options.distinctId }, '[posthog] Captured event (mock)');
    }
  },
  shutdown: async () => {
    if (client) {
      await client.shutdown();
    }
  },
};
