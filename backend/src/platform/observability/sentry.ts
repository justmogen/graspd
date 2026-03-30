import * as Sentry from '@sentry/node';

let sentryEnabled = false;

export function initSentry(): void {
  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn) {
    sentryEnabled = false;
    return;
  }

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    release: process.env.SENTRY_RELEASE,
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0),
  });

  sentryEnabled = true;
}

export function captureException(err: unknown, context?: Record<string, unknown>): void {
  if (!sentryEnabled) return;

  if (context) {
    Sentry.withScope((scope) => {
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
