/**
 * ChatInput
 *
 * Floating, auto-resizing input bar with premium glass-morphic styling.
 * Features:
 *   - Auto-grow textarea (capped at ~6 lines)
 *   - Animated gradient ring on focus
 *   - Pulsing send button when message is ready
 *   - Character count indicator
 *   - Keyboard hint (Shift+Enter)
 *   - Mobile-optimized touch targets
 */

import { useState, useRef, useCallback, useEffect } from 'react';

import { IntentChip } from '@/components/ui/intent-chip';
import { cn } from '@/lib/cn';

/** Maximum textarea height before it becomes scrollable (~7 lines) */
const MAX_TEXTAREA_HEIGHT = 176;
/** Soft character limit for visual indicator */
const CHAR_SOFT_LIMIT = 500;

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading?: boolean;
  /** When true, the input is muted and non-interactive (session ended) */
  isEnded?: boolean;
  /** Whether voice mode overlay is currently active */
  voiceMode?: boolean;
  /** Called when the mic button is pressed */
  onVoiceModeToggle?: () => void;
  className?: string;
}

export function ChatInput({
  onSend,
  isLoading = false,
  isEnded = false,
  voiceMode = false,
  onVoiceModeToggle,
  className,
}: ChatInputProps) {
  const [value, setValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  /** Grow / shrink the textarea to fit its content, capped at MAX_TEXTAREA_HEIGHT */
  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }, []);

  /** Reset height to single-line when value is cleared externally */
  useEffect(() => {
    if (value === '') {
      const el = textareaRef.current;
      if (el) el.style.height = 'auto';
    }
  }, [value]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setValue(e.target.value);
      resizeTextarea();
    },
    [resizeTextarea],
  );

  const handleSubmit = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || isLoading || isEnded) return;
    onSend(trimmed);
    setValue('');
    // Reset textarea height after send
    const el = textareaRef.current;
    if (el) el.style.height = 'auto';
    el?.focus();
  }, [value, isLoading, isEnded, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const disabled = isLoading || isEnded;
  const canSend = value.trim().length > 0 && !disabled;
  const charCount = value.length;
  const isOverSoftLimit = charCount > CHAR_SOFT_LIMIT;

  return (
    <div
      className={cn(
        'absolute bottom-2 left-1/2 w-[96%] max-w-4xl -translate-x-1/2',
        'sm:bottom-4 sm:w-[92%]',
        className,
      )}
    >
      <div
        className={cn(
          'relative flex flex-col rounded-xl shadow-float',
          'bg-surface/80 backdrop-blur-xl',
          'border border-border',
          'transition-all duration-normal',
          isFocused && !disabled && 'border-primary ring-1 ring-primary/10',
          disabled && 'opacity-60',
        )}
      >
        {/* ── Textarea row ─────────────────────────────────────── */}
        {isEnded ? (
          /* Session-ended state */
          <div className="flex items-center gap-2 px-4 py-3.5">
            <span className="material-symbols-outlined text-lg text-muted">check_circle</span>
            <span className="text-sm text-faint select-none">Session has ended</span>
          </div>
        ) : (
          <div className="relative">
            <textarea
              ref={textareaRef}
              value={value}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="Ask your AI tutor anything…"
              disabled={disabled}
              rows={1}
              className={cn(
                'peer w-full resize-none overflow-y-auto rounded-t-xl',
                'bg-transparent px-5 pt-4 pb-3',
                'text-base leading-relaxed text-foreground placeholder:text-muted/80',
                'border-none outline-none focus:ring-0',
                'disabled:cursor-not-allowed',
              )}
              style={{ maxHeight: MAX_TEXTAREA_HEIGHT }}
            />
          </div>
        )}

        {/* ── Toolbar row ──────────────────────────────────────── */}
        <div className="flex items-center gap-2 px-4 py-2.5 sm:gap-2 sm:py-3 border-t border-border/40">
          {/* Intent badge */}
          <IntentChip intent="tutoring" />

          {/* Character count — shown when approaching limit */}
          {charCount > CHAR_SOFT_LIMIT * 0.6 && (
            <span
              className={cn(
                'text-[10px] font-medium tabular-nums transition-colors',
                isOverSoftLimit ? 'text-warning' : 'text-muted/60',
              )}
            >
              {charCount}/{CHAR_SOFT_LIMIT}
            </span>
          )}

          {/* Spacer */}
          <div className="flex-1" />

          {/* Attach (placeholder — file upload coming soon) */}
          <button
            type="button"
            disabled={disabled}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-lg',
              'text-muted transition-colors duration-fast',
              'hover:bg-raised hover:text-foreground',
              'disabled:cursor-not-allowed disabled:opacity-40',
            )}
            aria-label="Attach file (coming soon)"
            title="Attach file — coming soon"
          >
            <span className="material-symbols-outlined text-xl">attach_file</span>
          </button>

          {/* Send / Mic */}
          {canSend ? (
            <button
              type="button"
              onClick={handleSubmit}
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-lg',
                'bg-primary text-inverse',
                'transition-colors duration-fast',
                'hover:bg-primary-hover',
              )}
              aria-label="Send message"
            >
              <span className="material-symbols-outlined text-xl translate-x-px">send</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={disabled}
              onClick={onVoiceModeToggle}
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-lg',
                'transition-colors duration-fast',
                voiceMode
                  ? 'bg-primary text-inverse hover:bg-primary-hover'
                  : 'bg-raised text-muted hover:bg-primary-muted hover:text-primary',
                'disabled:cursor-not-allowed disabled:opacity-40',
              )}
              aria-label={voiceMode ? 'Exit voice mode' : 'Activate voice mode'}
              title={voiceMode ? 'Exit voice mode' : 'Switch to voice mode'}
            >
              <span className="material-symbols-outlined text-xl">
                {voiceMode ? 'mic_off' : 'mic'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
