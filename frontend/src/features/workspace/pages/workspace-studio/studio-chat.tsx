import { useRef, useEffect, useState } from 'react';
import type { ChatMessage } from './types';

interface StudioChatProps {
  messages: ChatMessage[];
  isLoading?: boolean;
  workspaceName?: string;
  selectedSourceCount?: number;
  onSendMessage?: (message: string) => void;
  onClearMessages?: () => void;
}

export function StudioChat({
  messages,
  isLoading = false,
  workspaceName = 'Untitled notebook',
  selectedSourceCount = 0,
  onSendMessage,
  onClearMessages,
}: StudioChatProps) {
  const [input, setInput] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSendMessage?.(trimmed);
    setInput('');
  };

  return (
    <main className="flex-1 min-h-0 bg-white rounded-2xl flex flex-col shadow-sm border border-slate-100 relative min-w-0">
      {/* Header */}
      <div className="p-5 flex items-center justify-between border-b border-slate-50 shrink-0">
        <h2 className="text-xl font-semibold text-slate-900">Chat</h2>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="text-slate-400 hover:text-slate-600 transition-colors"
            aria-label="Chat options"
          >
            <svg
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="12" r="1" />
              <circle cx="12" cy="5" r="1" />
              <circle cx="12" cy="19" r="1" />
            </svg>
          </button>
          {menuOpen && (
            <>
              <button
                className="fixed inset-0 z-10 cursor-default"
                aria-hidden="true"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-lg border border-slate-200 z-20 min-w-44">
                <button
                  onClick={() => {
                    onClearMessages?.();
                    setMenuOpen(false);
                  }}
                  disabled={messages.length === 0}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-base">delete_sweep</span>
                  Clear chat history
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-10">
            {/* Amber book icon matching Figma */}
            <div className="mb-6 w-20 h-24 bg-amber-400 rounded-lg relative shadow-lg overflow-hidden flex flex-col items-center justify-center shrink-0">
              <div className="absolute left-0 top-0 bottom-0 w-3 bg-amber-500/50" />
              <div className="w-8 h-8 bg-white/30 rounded-full mb-2" />
              <div className="w-10 h-1 bg-white/20 rounded-full" />
            </div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">{workspaceName}</h1>
            <p className="text-slate-400 font-medium">
              {selectedSourceCount === 0
                ? 'No sources yet'
                : `${selectedSourceCount} source${selectedSourceCount !== 1 ? 's' : ''}`}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6 max-w-3xl mx-auto w-full pb-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 items-start ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-indigo-500 text-sm">
                      smart_toy
                    </span>
                  </div>
                )}
                <div
                  className={`rounded-2xl p-4 shadow-sm max-w-[85%] text-sm leading-relaxed ${
                    msg.role === 'assistant'
                      ? 'bg-slate-50 border border-slate-100 rounded-tl-sm text-slate-800'
                      : 'bg-indigo-500 text-white rounded-tr-sm'
                  }`}
                >
                  {msg.content}
                  {msg.role === 'assistant' &&
                    msg.sourceReferences &&
                    msg.sourceReferences.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap gap-2">
                        {msg.sourceReferences.map((ref) => (
                          <span
                            key={ref}
                            className="inline-flex items-center gap-1 text-[10px] font-medium bg-white border border-slate-200 px-2 py-1 rounded text-slate-500"
                          >
                            <span className="material-symbols-outlined text-[12px]">
                              picture_as_pdf
                            </span>
                            {ref}
                          </span>
                        ))}
                      </div>
                    )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-indigo-500 text-sm">
                    smart_toy
                  </span>
                </div>
                <div className="rounded-2xl rounded-tl-sm p-4 bg-slate-50 border border-slate-100">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:300ms]" />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-6 shrink-0">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto w-full">
          <div className="flex items-center bg-slate-50 border border-slate-100 rounded-full pl-6 pr-2 py-2 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:bg-white transition-all shadow-sm">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Start typing…"
              disabled={isLoading}
              className="flex-1 bg-transparent border-none outline-none focus:ring-0 text-slate-700 placeholder:text-slate-400 text-sm disabled:opacity-50"
            />
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 border-r border-slate-200">
                {selectedSourceCount} source{selectedSourceCount !== 1 ? 's' : ''}
              </span>
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="bg-indigo-500 text-white p-2.5 rounded-full hover:bg-indigo-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                aria-label="Send"
              >
                <svg
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  viewBox="0 0 24 24"
                >
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
