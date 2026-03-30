import { useRef, useState } from 'react';
import { Sparkles, Pencil, Check, X } from 'lucide-react';
import { motion } from 'framer-motion';

import { MarkdownRenderer } from '@/components/ui/markdown-renderer';
import { cn } from '@/lib/cn';
import type { ChatMessage as ChatMessageType } from '../types';
import { MessageActions } from './message-actions';
import { RichContentChips, type RichContentType } from './rich-content-chips';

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
  const aiContentRef = useRef<HTMLDivElement | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.content);

  const focusRichContent = (type: RichContentType) => {
    const root = aiContentRef.current;
    if (!root) return;

    const selectorByType: Record<RichContentType, string> = {
      math: '.katex-display, .katex',
      chem: '.katex-display, .katex',
      quiz: '[data-custom-block="quiz"], [data-custom-block="quiz-fallback"]',
      diagram: '[data-custom-block="mermaid"]',
    };

    const target = root.querySelector<HTMLElement>(selectorByType[type]);
    if (!target) return;

    target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });

    const prevOutline = target.style.outline;
    const prevOutlineOffset = target.style.outlineOffset;
    target.style.outline = '2px solid rgba(100, 103, 242, 0.45)';
    target.style.outlineOffset = '3px';

    window.setTimeout(() => {
      target.style.outline = prevOutline;
      target.style.outlineOffset = prevOutlineOffset;
    }, 900);
  };

  if (isEditing) {
    return (
      <div
        className={cn(
          'group/message relative flex w-full gap-3 transition-all duration-300 sm:gap-4 justify-end',
        )}
      >
        <div className="relative flex w-full max-w-[92%] flex-col sm:max-w-2xl">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            className="w-full resize-none overflow-y-auto rounded-[20px] bg-surface px-4 py-3 text-[14px] sm:text-[15px] font-normal leading-relaxed text-foreground shadow-sm ring-1 ring-border/50 focus:outline-none focus:ring-2 focus:ring-primary/40 custom-scrollbar min-h-25"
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
        'group/message relative flex w-full gap-2.5 transition-all duration-300 sm:gap-4',
        isAI ? 'justify-start' : 'justify-end',
      )}
    >
      {/* ── Avatar Column (AI Only) ── */}
      {isAI && (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-linear-to-br from-indigo-500/20 to-violet-500/10 ring-1 ring-primary/10 shadow-[0_0_15px_-3px_rgba(99,102,241,0.15)] sm:h-9 sm:w-9 sm:rounded-[14px]">
          <Sparkles className="h-3.5 w-3.5 text-primary sm:h-4 sm:w-4" strokeWidth={2.5} />
        </div>
      )}

      {/* ── Content Column ── */}
      <div
        className={cn(
          'flex flex-col',
          isAI ? 'w-full max-w-[84ch] items-start' : 'relative max-w-[90%] items-end sm:max-w-2xl',
        )}
      >
        {/* Bubble / Document Flow */}
        <div
          className={cn(
            isAI
              ? 'w-full py-1 text-[14px] font-normal leading-[1.65] text-foreground sm:py-1.5 sm:text-[15px] sm:leading-[1.68]'
              : 'rounded-[22px] rounded-br-[4px] bg-linear-to-br from-primary to-primary-hover px-3.5 py-2.5 text-[14px] font-normal leading-relaxed text-primary-foreground ring-1 ring-primary/20 shadow-[0_10px_26px_-16px_rgba(80,83,204,0.62)] sm:rounded-[26px] sm:rounded-br-sm sm:px-5 sm:py-3 sm:text-[15px]',
          )}
        >
          {isAI ? (
            message.content ? (
              <>
                <RichContentChips
                  content={message.content}
                  parsedContent={message.parsedContent}
                  onSelectType={focusRichContent}
                />
                <div ref={aiContentRef}>
                  <MarkdownRenderer content={message.content} />
                </div>
              </>
            ) : (
              <div className="flex h-6 items-center gap-1.5 px-2">
                {[0, 0.2, 0.4].map((delay) => (
                  <motion.span
                    key={delay}
                    className="h-2 w-2 rounded-full bg-primary"
                    animate={{ y: [0, -4, 0, 0], opacity: [0.3, 1, 0.3, 0.3] }}
                    transition={{ duration: 1.4, times: [0, 0.3, 0.6, 1], ease: 'easeInOut', repeat: Infinity, delay }}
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
          <div className="mt-1.5 w-full sm:mt-2">
            <MessageActions onSend={onSend} isLastMessage={isLastMessage} />
          </div>
        )}
      </div>
    </div>
  );
}
