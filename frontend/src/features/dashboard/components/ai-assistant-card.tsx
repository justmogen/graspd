/**
 * AiAssistantCard
 *
 * Right-column card providing a quick-access AI study assistant interface.
 * Shows a contextual prompt based on the last session topic and chip quick-
 * replies. Navigates to /tutoring for full conversation.
 */

import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';

import type { Session } from '@/lib/session-api';
import { subjectMeta } from '../utils';

interface AiAssistantCardProps {
  lastSession?: Session | null;
}

export function AiAssistantCard({ lastSession }: AiAssistantCardProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const meta = lastSession ? subjectMeta(lastSession.subject) : null;
  const topic = lastSession?.activeSubStrandLabel ?? lastSession?.title ?? meta?.label;

  const promptText = topic
    ? `Hey! I noticed you're working on ${topic}. Want a quick 5-min summary?`
    : "Hey! I'm your AI study assistant. What would you like to learn today?";

  const quickChips = topic
    ? ['Yes, please', 'Not now', 'More topics…']
    : ['Start a session', 'Browse subjects', 'Ask me anything'];

  function handleSend() {
    const trimmed = query.trim();
    if (!trimmed) return;
    void navigate({
      to: '/tutoring',
      search: lastSession ? { subject: lastSession.subject, sessionId: lastSession.id } : {},
    });
  }

  function handleChip(chip: string) {
    if (chip === 'Not now') return;
    if (chip === 'Browse subjects' || chip === 'Start a session') {
      void navigate({ to: '/sessionConfig' });
      return;
    }
    void navigate({
      to: '/tutoring',
      search: lastSession ? { subject: lastSession.subject } : {},
    });
  }

  return (
    <div className="glass-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 bg-primary p-4 text-white">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
          <span className="material-symbols-outlined text-sm">auto_awesome</span>
        </div>
        <p className="text-sm font-bold">Graspd AI Assistant</p>
      </div>

      {/* Body */}
      <div className="p-6">
        <p className="mb-4 text-xs leading-relaxed text-muted">{promptText}</p>

        {/* Quick chips */}
        <div className="mb-6 flex flex-wrap gap-2">
          {quickChips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleChip(chip)}
              className="rounded-pill border border-border bg-surface px-3 py-1.5 text-[10px] font-bold text-muted shadow-sm transition-all hover:border-primary hover:text-primary"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask anything…"
            className="w-full rounded-lg border border-border bg-surface py-3 pl-4 pr-12 text-xs text-foreground placeholder:text-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <button
            type="button"
            onClick={handleSend}
            aria-label="Send"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-primary transition-colors hover:text-primary-hover"
          >
            <span className="material-symbols-outlined text-lg">send</span>
          </button>
        </div>
      </div>
    </div>
  );
}
