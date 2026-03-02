import type { ReactNode } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  ChatBubble                                                               */
/*  Message bubble with user / AI variants, timestamp, and action slots.     */
/* ────────────────────────────────────────────────────────────────────────── */

export type ChatBubbleVariant = 'user' | 'ai';

interface ChatBubbleProps {
  variant: ChatBubbleVariant;
  children: ReactNode;
  /** ISO timestamp or formatted string. */
  timestamp?: string;
  /** Slot for action buttons (copy, regenerate, thumbs up/down). */
  actions?: ReactNode;
  /** Avatar element rendered beside the bubble. */
  avatar?: ReactNode;
  className?: string;
}

const bubbleStyles: Record<ChatBubbleVariant, string> = {
  user: 'bg-primary text-white rounded-2xl rounded-br-md',
  ai:   'bg-surface-sunken text-text-slate-dark rounded-2xl rounded-bl-md',
};

const alignStyles: Record<ChatBubbleVariant, string> = {
  user: 'flex-row-reverse',
  ai:   'flex-row',
};

export default function ChatBubble({
  variant,
  children,
  timestamp,
  actions,
  avatar,
  className = '',
}: ChatBubbleProps) {
  return (
    <div className={['flex items-end gap-2.5', alignStyles[variant], className].join(' ')}>
      {/* Avatar */}
      {avatar && <div className="shrink-0">{avatar}</div>}

      {/* Bubble + meta */}
      <div className={['flex max-w-[75%] flex-col gap-1', variant === 'user' ? 'items-end' : 'items-start'].join(' ')}>
        <div className={['px-4 py-3 text-sm leading-relaxed', bubbleStyles[variant]].join(' ')}>
          {children}
        </div>

        {/* Timestamp + actions row */}
        {(timestamp || actions) && (
          <div className="flex items-center gap-2 px-1">
            {timestamp && (
              <span className="text-[11px] text-text-slate-faint">{timestamp}</span>
            )}
            {actions && <div className="flex items-center gap-1">{actions}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  TypingIndicator                                                          */
/*  Three-dot animation shown while AI is generating.                        */
/* ────────────────────────────────────────────────────────────────────────── */

export function TypingIndicator({ className = '' }: { className?: string }) {
  return (
    <div className={['flex items-center gap-1 px-4 py-3', className].join(' ')} aria-label="AI is thinking">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-2 w-2 rounded-full bg-text-slate-faint"
          style={{
            animation: 'typing-dot 1.2s ease-in-out infinite',
            animationDelay: `${i * 0.2}s`,
          }}
        />
      ))}
    </div>
  );
}
