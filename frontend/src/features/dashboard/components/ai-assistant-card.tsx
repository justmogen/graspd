/**
 * AiAssistantCard
 *
 * Right-column card providing a quick-access AI study assistant interface.
 * Shows a contextual prompt based on the last session topic and allows
 * inline conversation directly within the card.
 */

import { useState, useRef, useEffect } from 'react';

import type { Session } from '@/lib/session-api';
import { subjectMeta } from '../utils';
import { streamRagAsk } from '@/features/rag/api/rag-stream';
import { useUserStore } from '@/stores/user-store';
import { cn } from '@/lib/cn';

interface AiAssistantCardProps {
  lastSession?: Session | null;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

let msgId = 0;
const nextId = () => `msg-${++msgId}`;

export function AiAssistantCard({ lastSession }: AiAssistantCardProps) {
  const grade = useUserStore((s) => s.grade) ?? 7;
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const meta = lastSession ? subjectMeta(lastSession.subject) : null;
  const topic = lastSession?.activeSubStrandLabel ?? lastSession?.title ?? meta?.label;

  const promptText = topic
    ? `Hey! I noticed you're working on ${topic}. Want a quick 5-min summary?`
    : "Hey! I'm your AI study assistant. What would you like to learn today?";

  const quickChips = topic ? ['Yes, please', 'More topics…'] : ['Ask me anything'];

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;

    setExpanded(true);
    const subject = lastSession?.subject ?? 'general';

    const userMsg: ChatMessage = {
      id: nextId(),
      role: 'user',
      content: trimmed,
    };

    const aiMsgId = nextId();
    const aiMsg: ChatMessage = {
      id: aiMsgId,
      role: 'assistant',
      content: '',
    };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setIsStreaming(true);
    setQuery('');

    const history = [...messages, userMsg]
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    await streamRagAsk(
      {
        query: trimmed,
        grade,
        subject,
        history: history.slice(0, -1),
        sessionId: lastSession?.id,
        strandLabel: lastSession?.activeSubStrandLabel ?? undefined,
      },
      {
        onToken: (chunk) =>
          setMessages((prev) =>
            prev.map((m) => (m.id === aiMsgId ? { ...m, content: m.content + chunk } : m)),
          ),
        onError: (msg) =>
          setMessages((prev) => prev.map((m) => (m.id === aiMsgId ? { ...m, content: msg } : m))),
        onDone: () => setIsStreaming(false),
      },
    );
  }

  function handleClose() {
    setExpanded(false);
    setMessages([]);
    setQuery('');
  }

  function handleChip(chip: string) {
    setExpanded(true);
    void handleSend(chip);
  }

  return (
    <div
      className={cn(
        'glass-card flex flex-col overflow-hidden transition-all duration-300 ease-in-out',
        expanded || messages.length > 0 ? 'h-150' : 'h-auto',
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 bg-primary p-4 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
            <span className="material-symbols-outlined text-sm">auto_awesome</span>
          </div>
          <p className="text-sm font-bold">Graspd AI Assistant</p>
        </div>

        {/* Close button - only visible when expanded */}
        {(expanded || messages.length > 0) && (
          <button
            type="button"
            onClick={handleClose}
            aria-label="Minimize chat"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 transition-colors hover:bg-white/30"
          >
            <span className="material-symbols-outlined text-sm">close</span>
          </button>
        )}
      </div>

      {/* Body - compact view */}
      {!expanded && messages.length === 0 && (
        <div className="p-6">
          <p className="mb-4 text-xs leading-relaxed text-muted">{promptText}</p>

          {/* Quick chips */}
          <div className="mb-6 flex flex-wrap gap-2">
            {quickChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleChip(chip)}
                disabled={isStreaming}
                className="rounded-pill border border-border bg-surface px-3 py-1.5 text-[10px] font-bold text-muted shadow-sm transition-all hover:border-primary hover:text-primary disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Compact input */}
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setExpanded(true)}
              onKeyDown={(e) => e.key === 'Enter' && !isStreaming && void handleSend(query)}
              placeholder="Ask anything…"
              disabled={isStreaming}
              className="w-full rounded-lg border border-border bg-surface py-3 pl-4 pr-12 text-xs text-foreground placeholder:text-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
            />
            <button
              type="button"
              onClick={() => void handleSend(query)}
              disabled={isStreaming || !query.trim()}
              aria-label="Send"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-primary transition-colors hover:text-primary-hover disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-lg">
                {isStreaming ? 'hourglass_empty' : 'send'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Messages area - expanded view */}
      {(expanded || messages.length > 0) && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
          {messages.length === 0 ? (
            <>
              {/* Welcome prompt */}
              <p className="text-xs leading-relaxed text-muted">{promptText}</p>

              {/* Quick chips */}
              <div className="flex flex-wrap gap-2">
                {quickChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleChip(chip)}
                    disabled={isStreaming}
                    className="rounded-pill border border-border bg-surface px-3 py-1.5 text-[10px] font-bold text-muted shadow-sm transition-all hover:border-primary hover:text-primary disabled:opacity-50"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}
                >
                  <div
                    className={cn(
                      'max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed',
                      msg.role === 'user'
                        ? 'bg-primary text-white'
                        : 'bg-surface text-foreground border border-border',
                    )}
                  >
                    {msg.content || <span className="text-faint italic">Thinking...</span>}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>
      )}

      {/* Input area - expanded view only */}
      {(expanded || messages.length > 0) && (
        <div className="border-t border-border p-4">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !isStreaming && void handleSend(query)}
              placeholder="Ask anything…"
              disabled={isStreaming}
              className="w-full rounded-lg border border-border bg-surface py-3 pl-4 pr-12 text-xs text-foreground placeholder:text-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
            />
            <button
              type="button"
              onClick={() => void handleSend(query)}
              disabled={isStreaming || !query.trim()}
              aria-label="Send"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-primary transition-colors hover:text-primary-hover disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-lg">
                {isStreaming ? 'hourglass_empty' : 'send'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
