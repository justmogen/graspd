import * as Sentry from '@sentry/node';
import type { Scope } from '@sentry/node';
import { env } from '../../env.ts';

let sentryEnabled = false;

export function initSentry(): void {
  const dsn = env.SENTRY_DSN?.trim();
  if (!dsn) {
    sentryEnabled = false;
    return;
  }

  Sentry.init({
    dsn,
    environment: env.NODE_ENV,
    release: env.SENTRY_RELEASE,
    tracesSampleRate: env.SENTRY_TRACES_SAMPLE_RATE,
  });

  sentryEnabled = true;
}

export function captureException(err: unknown, context?: Record<string, unknown>): void {
  if (!sentryEnabled) return;

  if (context) {
    Sentry.withScope((scope: Scope) => {
      scope.setContext('request', context);
      Sentry.captureException(err);
    });
    return;
  }

  Sentry.captureException(err);
}

export function isSentryEnabled(): boolean {
  return sentryEnabled;
}
