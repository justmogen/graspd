import { useState } from 'react';
import { Sparkles, Pencil, Check, X } from 'lucide-react';

import { MarkdownRenderer } from '@/components/ui/markdown-renderer';
import { cn } from '@/lib/cn';
import type { ChatMessage as ChatMessageType } from '../types';
import { MessageActions } from './message-actions';

interface ChatMessageProps {
  message: ChatMessageType;
  /** Forward to MessageActions so "I don't get it" / "Explain differently" can send */
  onSend?: (message: string) => void;
  /** When true, action buttons are always visible (for the most recent AI message) */
  isLastMessage?: boolean;
  /** If true, the message is currently being streamed/typed. Actions should be hidden. */
  isStreaming?: boolean;
  /** Called when a user message is edited and resubmitted */
  onEdit?: (messageId: string, newText: string) => void;
}

export function ChatMessage({
  message,
  onSend,
  isLastMessage = false,
  isStreaming = false,
  onEdit,
}: ChatMessageProps) {
  const isAI = message.role === 'assistant';
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.content);

  if (isEditing) {
    return (
      <div
        className={cn(
          'group/message relative flex w-full gap-4 transition-all duration-300 justify-end',
        )}
      >
        <div className="flex flex-col w-full max-w-[85%] sm:max-w-2xl relative">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            className="w-full resize-none overflow-y-auto rounded-[20px] bg-surface px-4 py-3 text-[14px] sm:text-[15px] font-normal leading-relaxed text-foreground shadow-sm ring-1 ring-border/50 focus:outline-none focus:ring-2 focus:ring-primary/40 custom-scrollbar min-h-[100px]"
          />
          <div className="flex justify-end gap-2 mt-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold tracking-wide text-muted hover:bg-raised hover:text-foreground transition-colors"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2.5} />
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                if (onEdit && editText.trim() && editText !== message.content) {
                  onEdit(message.id, editText);
                }
              }}
              className="flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[12px] font-semibold tracking-wide text-inverse hover:bg-primary-hover transition-colors shadow-sm"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              Save & Submit
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'group/message relative flex w-full gap-4 transition-all duration-300',
        isAI ? 'justify-start' : 'justify-end',
      )}
    >
      {/* ── Avatar Column (AI Only) ── */}
      {isAI && (
        <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br from-indigo-500/20 to-violet-500/10 border border-primary/20 shadow-[0_0_15px_-3px_rgba(99,102,241,0.15)] ring-1 ring-primary/10">
          <Sparkles className="h-4 w-4 text-primary" strokeWidth={2.5} />
        </div>
      )}

      {/* ── Content Column ── */}
      <div
        className={cn(
          'flex flex-col',
          isAI ? 'w-full max-w-[85ch] items-start' : 'max-w-[85%] sm:max-w-2xl items-end relative',
        )}
      >
        {/* Bubble / Document Flow */}
        <div
          className={cn(
            isAI
              ? 'py-1.5 text-[14px] sm:text-[15px] font-medium leading-[1.8] text-foreground w-full'
              : 'rounded-[24px] sm:rounded-[26px] rounded-br-[4px] sm:rounded-br-[8px] bg-primary px-4 sm:px-5 py-2.5 sm:py-3 text-[14px] sm:text-[15px] font-normal leading-relaxed text-primary-foreground shadow-sm ring-1 ring-black/5',
          )}
        >
          {isAI ? (
            message.content ? (
              <MarkdownRenderer content={message.content} />
            ) : (
              <div className="flex h-6 items-center gap-1.5 px-2">
                {[0, 200, 400].map((delay) => (
                  <span
                    key={delay}
                    className="h-2 w-2 rounded-full bg-primary"
                    style={{
                      animation: 'typing-dot 1.4s ease-in-out infinite',
                      animationDelay: `${delay}ms`,
                    }}
                  />
                ))}
              </div>
            )
          ) : (
            <p className="whitespace-pre-wrap">{message.content}</p>
          )}
        </div>

        {/* ── User Edit Button ── */}
        {!isAI && onEdit && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className={cn(
              'mt-1.5 flex lg:mt-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold tracking-wide uppercase text-muted transition-all duration-200',
              'hover:bg-surface hover:text-foreground hover:shadow-sm',
              'lg:absolute lg:-left-12 lg:top-1.5 lg:p-2 lg:opacity-0 lg:group-hover/message:opacity-100 lg:bg-background',
            )}
            title="Edit message"
          >
            <Pencil className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span className="lg:hidden">Edit</span>
          </button>
        )}

        {/* ── Action bar (AI Only) ── */}
        {isAI && onSend && !isStreaming && (
          <div className="mt-2 w-full">
            <MessageActions onSend={onSend} isLastMessage={isLastMessage} />
          </div>
        )}
      </div>
    </div>
  );
}
