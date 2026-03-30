import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { subscribeToErrors, type AppErrorNotice } from '@/lib/error-notifier';

const MAX_NOTICES = 3;
const DISMISS_AFTER_MS = 6000;

function getNoticeClasses(severity: AppErrorNotice['severity']): string {
  if (severity === 'warning') {
    return 'border-warning/40';
  }

  if (severity === 'info') {
    return 'border-primary/35';
  }

  return 'border-error/30';
}

function getIconClass(severity: AppErrorNotice['severity']): string {
  if (severity === 'warning') {
    return 'text-warning';
  }

  if (severity === 'info') {
    return 'text-primary';
  }

  return 'text-error';
}

export function GlobalErrorNotifier() {
  const [notices, setNotices] = useState<AppErrorNotice[]>([]);

  useEffect(() => {
    return subscribeToErrors((notice) => {
      setNotices((prev) => [notice, ...prev].slice(0, MAX_NOTICES));
    });
  }, []);

  useEffect(() => {
    if (notices.length === 0) return;

    const timers = notices.map((notice) =>
      setTimeout(() => {
        setNotices((prev) => prev.filter((item) => item.id !== notice.id));
      }, DISMISS_AFTER_MS),
    );

    return () => {
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [notices]);

  const rendered = useMemo(
    () =>
      notices.map((notice) => (
        <div
          key={notice.id}
          className={`pointer-events-auto rounded-xl border bg-surface/95 px-4 py-3 shadow-md backdrop-blur ${getNoticeClasses(notice.severity)}`}
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className={`mt-0.5 h-4 w-4 shrink-0 ${getIconClass(notice.severity)}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">{notice.message}</p>
              {notice.source ? (
                <p className="mt-1 text-xs text-muted-foreground">Source: {notice.source}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setNotices((prev) => prev.filter((item) => item.id !== notice.id))}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition hover:bg-surface"
              aria-label="Dismiss error notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )),
    [notices],
  );

  if (notices.length === 0) return null;

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-400 flex w-[min(92vw,28rem)] flex-col gap-2">
      {rendered}
    </div>
  );
}
