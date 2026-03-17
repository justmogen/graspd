/**
 * Called by:
 *   - tutoring-store.selectTopic   (POST /api/sessions/start — findOrCreate)
 *   - useSessionHistory hook       (GET /api/sessions/:id/messages)
 */

import api from './api-client';

export interface Session {
  id: string;
  userId: string;
  mode: 'deep_dive' | 'quickfire';
  grade: number;
  subject: string;
  title: string | null;
  activeSubStrandId: string | null;
  activeSubStrandLabel: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** true when the session was just created; false when an existing one was found. */
  created?: boolean;
}

// ─── API calls ────────────────────────────────────────────────────────────────

/**
 * Find-or-create a session scoped to a specific sub-strand.
 * Returns an existing open session if one exists, otherwise creates a new one.
 */
export async function startSession(payload: {
  mode: 'deep_dive' | 'quickfire';
  subject: string;
  subStrandId?: string;
  subStrandLabel?: string;
}): Promise<Session> {
  const { data } = await api.post<Session>('/sessions/start', payload);
  return data;
}

export async function getSessionMessages(sessionId: string): Promise<
  {
    id: string;
    sessionId: string;
    role: 'user' | 'assistant';
    content: string;
    metadata: string | null;
    createdAt: string;
  }[]
> {
  const { data } = await api.get<
    {
      id: string;
      sessionId: string;
      role: 'user' | 'assistant';
      content: string;
      metadata: string | null;
      createdAt: string;
    }[]
  >(`/sessions/${sessionId}/messages`);
  return data ?? [];
}

/** GET /api/sessions — list the authenticated user's sessions, newest first. */
export async function listSessions(params?: {
  limit?: number;
  cursor?: string;
}): Promise<Session[]> {
  const { data } = await api.get<Session[]>('/sessions', { params });
  return data ?? [];
}

export async function deleteSession(sessionId: string): Promise<void> {
  await api.delete(`/sessions/${sessionId}`);
}
