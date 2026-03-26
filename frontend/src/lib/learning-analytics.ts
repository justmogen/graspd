import api, { BASE_URL, getAuthHeaders } from './api-client';

type AnalyticsCategory = 'quiz' | 'diagram' | 'chat' | 'interaction';

interface AnalyticsContextProvider {
  getConversationId: () => string | null;
  getSubjectId: () => string | null;
  getGrade: () => number | null;
}

interface BufferedEvent {
  clientEventId: string;
  name: string;
  category: AnalyticsCategory;
  conversationId?: string;
  subjectId?: string;
  grade?: number;
  occurredAt: string;
  payload: Record<string, unknown>;
}

const STORAGE_KEY = 'graspd.analytics.queue.v1';
const MAX_QUEUE_SIZE = 250;
const MAX_BATCH_SIZE = 25;
const BASE_RETRY_MS = 1_500;
const MAX_RETRY_MS = 20_000;
const FLUSH_INTERVAL_MS = 5_000;

let contextProvider: AnalyticsContextProvider | null = null;
let queue: BufferedEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let isFlushing = false;
let retryCount = 0;
let isInitialized = false;
let authHeadersCache: Record<string, string> = {};
let activeSubscribers = 0;

const domEventHandlers: Record<(typeof DOM_EVENT_NAMES)[number], (evt: Event) => void> = {
  'graspd.quiz.viewed': (evt) => {
    const custom = evt as CustomEvent<unknown>;
    captureDomEvent('graspd.quiz.viewed', custom.detail);
  },
  'graspd.quiz.attempted': (evt) => {
    const custom = evt as CustomEvent<unknown>;
    captureDomEvent('graspd.quiz.attempted', custom.detail);
  },
  'graspd.quiz.reset': (evt) => {
    const custom = evt as CustomEvent<unknown>;
    captureDomEvent('graspd.quiz.reset', custom.detail);
  },
  'graspd.diagram.rendered': (evt) => {
    const custom = evt as CustomEvent<unknown>;
    captureDomEvent('graspd.diagram.rendered', custom.detail);
  },
  'graspd.diagram.failed': (evt) => {
    const custom = evt as CustomEvent<unknown>;
    captureDomEvent('graspd.diagram.failed', custom.detail);
  },
};

async function refreshAuthHeadersCache(): Promise<void> {
  try {
    authHeadersCache = await getAuthHeaders();
  } catch {
    authHeadersCache = {};
  }
}

function loadQueueFromStorage(): BufferedEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as BufferedEvent[]) : [];
  } catch {
    return [];
  }
}

function persistQueue(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // no-op: analytics persistence must never break app behavior
  }
}

function nextClientEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function mapDomEventToAnalytics(
  eventName: string,
): { name: string; category: AnalyticsCategory } | null {
  if (eventName === 'graspd.quiz.viewed') return { name: 'quiz.viewed', category: 'quiz' };
  if (eventName === 'graspd.quiz.attempted') return { name: 'quiz.attempted', category: 'quiz' };
  if (eventName === 'graspd.quiz.reset') return { name: 'quiz.reset', category: 'interaction' };
  if (eventName === 'graspd.diagram.rendered')
    return { name: 'diagram.rendered', category: 'diagram' };
  if (eventName === 'graspd.diagram.failed') return { name: 'diagram.failed', category: 'diagram' };
  return null;
}

function scheduleFlush(delayMs = FLUSH_INTERVAL_MS): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushAnalyticsQueue();
  }, delayMs);
}

function clearFlushTimer(): void {
  if (!flushTimer) return;
  clearTimeout(flushTimer);
  flushTimer = null;
}

function flushAnalyticsQueueWithKeepalive(): void {
  if (queue.length === 0) return;

  const batch = queue.slice(0, MAX_BATCH_SIZE);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...authHeadersCache,
  };

  try {
    void fetch(`${BASE_URL}/analytics/events`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ events: batch }),
      keepalive: true,
    });
  } catch {
    // best-effort only
  }
}

async function flushAnalyticsQueue(): Promise<void> {
  if (isFlushing || queue.length === 0) return;
  if (!navigator.onLine) {
    scheduleFlush(MAX_RETRY_MS);
    return;
  }

  if (!authHeadersCache.Authorization) {
    await refreshAuthHeadersCache();
  }

  isFlushing = true;

  try {
    const batch = queue.slice(0, MAX_BATCH_SIZE);
    await api.post('/analytics/events', { events: batch });

    queue = queue.slice(batch.length);
    persistQueue();

    retryCount = 0;
    if (queue.length > 0) {
      scheduleFlush(250);
    }
  } catch {
    retryCount += 1;
    const backoff = Math.min(BASE_RETRY_MS * 2 ** Math.max(0, retryCount - 1), MAX_RETRY_MS);
    scheduleFlush(backoff);
  } finally {
    isFlushing = false;
  }
}

function enqueue(event: Omit<BufferedEvent, 'clientEventId' | 'occurredAt'>): void {
  const buffered: BufferedEvent = {
    clientEventId: nextClientEventId(),
    occurredAt: new Date().toISOString(),
    ...event,
  };

  queue.push(buffered);
  if (queue.length > MAX_QUEUE_SIZE) {
    queue = queue.slice(queue.length - MAX_QUEUE_SIZE);
  }

  persistQueue();
  scheduleFlush();
}

function captureDomEvent(eventName: string, detail: unknown): void {
  const mapped = mapDomEventToAnalytics(eventName);
  if (!mapped || !contextProvider) return;

  const payload =
    detail && typeof detail === 'object' && !Array.isArray(detail)
      ? (detail as Record<string, unknown>)
      : {};

  enqueue({
    name: mapped.name,
    category: mapped.category,
    conversationId: contextProvider.getConversationId() ?? undefined,
    subjectId: contextProvider.getSubjectId() ?? undefined,
    grade: contextProvider.getGrade() ?? undefined,
    payload,
  });
}

function onVisibilityChange() {
  if (document.visibilityState === 'hidden') {
    clearFlushTimer();
    void flushAnalyticsQueue();
  }
}

function onOnline() {
  void refreshAuthHeadersCache();
  scheduleFlush(300);
}

function onBeforeUnload() {
  clearFlushTimer();
  flushAnalyticsQueueWithKeepalive();
}

const DOM_EVENT_NAMES = [
  'graspd.quiz.viewed',
  'graspd.quiz.attempted',
  'graspd.quiz.reset',
  'graspd.diagram.rendered',
  'graspd.diagram.failed',
] as const;

export function startLearningAnalytics(provider: AnalyticsContextProvider): () => void {
  contextProvider = provider;
  activeSubscribers += 1;

  if (!isInitialized) {
    queue = loadQueueFromStorage();
    void refreshAuthHeadersCache();

    DOM_EVENT_NAMES.forEach((name) => {
      window.addEventListener(name, domEventHandlers[name]);
    });

    window.addEventListener('online', onOnline);
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('visibilitychange', onVisibilityChange);

    isInitialized = true;
    scheduleFlush(500);
  }

  return () => {
    activeSubscribers = Math.max(0, activeSubscribers - 1);
    if (activeSubscribers > 0) return;

    contextProvider = null;
    clearFlushTimer();

    DOM_EVENT_NAMES.forEach((name) => {
      window.removeEventListener(name, domEventHandlers[name]);
    });
    window.removeEventListener('online', onOnline);
    window.removeEventListener('beforeunload', onBeforeUnload);
    document.removeEventListener('visibilitychange', onVisibilityChange);

    isInitialized = false;
  };
}
