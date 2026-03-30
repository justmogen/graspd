import { notifyError, subscribeToErrors } from './error-notifier';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

async function runTests(): Promise<void> {
  const notices: Array<{ message: string; dedupeKey: string; severity: 'error' | 'warning' | 'info' }> = [];

  const unsubscribe = subscribeToErrors((notice) => {
    notices.push({
      message: notice.message,
      dedupeKey: notice.dedupeKey,
      severity: notice.severity,
    });
  });

  notifyError(new Error('Network down'), {
    source: 'api',
    severity: 'error',
    dedupeKey: 'dup-key',
    dedupeWindowMs: 1000,
  });

  notifyError(new Error('Network down'), {
    source: 'query',
    severity: 'error',
    dedupeKey: 'dup-key',
    dedupeWindowMs: 1000,
  });

  assert(notices.length === 1, 'duplicate errors in dedupe window should emit one notice');
  assert(notices[0]?.dedupeKey === 'dup-key', 'dedupe key should be preserved on notice');

  await new Promise((resolve) => setTimeout(resolve, 10));

  notifyError(new Error('Validation failed'), {
    source: 'api',
    severity: 'warning',
    dedupeKey: 'warn-key',
    dedupeWindowMs: 1000,
  });

  assert(notices.length === 2, 'distinct dedupe keys should emit separate notices');
  assert(notices[1]?.severity === 'warning', 'severity should be preserved on notice');

  unsubscribe();
}

void runTests();
