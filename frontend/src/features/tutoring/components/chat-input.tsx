import { useState, useRef, useCallback, useEffect } from 'react';
import { CheckCircle2, Send, Mic, MicOff, StopCircle, Library } from 'lucide-react';

import { IntentChip } from '@/components/ui/intent-chip';
import { cn } from '@/lib/cn';

/** Maximum textarea height before it becomes scrollable (~7 lines) */
const MAX_TEXTAREA_HEIGHT = 176;
/** Soft character limit for visual indicator */
const CHAR_SOFT_LIMIT = 500;

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading?: boolean;
  isDisabled?: boolean;
  /** When true, the input is muted and non-interactive (conversation ended) */
  isEnded?: boolean;
  /** Whether voice mode overlay is currently active */
  voiceMode?: boolean;
  /** Called when the mic button is pressed */
  onVoiceModeToggle?: () => void;
  /** Called when the stop button is pressed during streaming */
  onStop?: () => void;
  /** Whether specific context is currently enabled */
  contextEnabled?: boolean;
  /** Reports rendered dock height so overlays can avoid covering the input */
  onHeightChange?: (height: number) => void;
  contextScopeDisplay?: React.ReactNode;
  contextScopeText?: string;
  className?: string;
}

export function ChatInput({
  onSend,
  isLoading = false,
  isDisabled = false,
  isEnded = false,
  voiceMode = false,
  onVoiceModeToggle,
  onStop,
  contextEnabled = true,
  onHeightChange,
  contextScopeDisplay,
  contextScopeText,
  className,
}: ChatInputProps) {
  const [value, setValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [showContextDetails, setShowContextDetails] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!onHeightChange) return;
    const el = containerRef.current;
    if (!el) return;

    const emit = () => onHeightChange(el.getBoundingClientRect().height);
    emit();

    const observer = new ResizeObserver(emit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [onHeightChange]);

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

  const disabled = isLoading || isEnded || isDisabled;
  const canSend = value.trim().length > 0 && !disabled;
  const charCount = value.length;
  const isOverSoftLimit = charCount > CHAR_SOFT_LIMIT;

  return (
    <div
      ref={containerRef}
      className={cn(
        'absolute bottom-0 left-0 right-0 z-40 bg-linear-to-t from-background via-background to-transparent px-3.5 pt-2 pb-4 sm:px-8 sm:pb-8',
        className,
      )}
    >
      <div className="mx-auto w-full max-w-4xl">
        <div
          className={cn(
            'chat-input-dock relative flex flex-col overflow-hidden rounded-[22px] sm:rounded-[32px]',
            'border border-border/60 bg-surface/85 backdrop-blur-3xl shadow-[0_10px_44px_-15px_rgba(0,0,0,0.16)]',
            'transition-all duration-400 ease-out',
            isFocused &&
              !disabled &&
              'border-primary/40 shadow-[0_8px_40px_-12px_rgba(99,102,241,0.2)] ring-4 ring-primary/10',
            disabled && 'opacity-70',
          )}
        >
          {/* ── Textarea row ─────────────────────────────────────── */}
          {isEnded ? (
            /* Conversation-ended state */
            <div className="flex items-center gap-3 px-6 py-5">
              <CheckCircle2 className="w-5 h-5 text-muted" />
              <span className="text-[15px] font-medium text-faint select-none tracking-tight">
                Conversation has ended
              </span>
            </div>
          ) : (
            <div className="relative pt-1 pl-1">
              <textarea
                ref={textareaRef}
                value={value}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                placeholder={
                  contextEnabled ? 'Ask about this topic...' : 'Ask your AI tutor anything...'
                }
                disabled={disabled}
                rows={1}
                className={cn(
                  'peer w-full resize-none overflow-y-auto rounded-t-[32px]',
                  'bg-transparent px-4 sm:px-6 pt-3.5 sm:pt-5 pb-2',
                  'text-[14px] sm:text-[15px] font-normal leading-[1.62] tracking-tight text-foreground placeholder:text-muted/60',
                  'border-none outline-none focus:ring-0',
                  'disabled:cursor-not-allowed custom-scrollbar',
                )}
                style={{ maxHeight: MAX_TEXTAREA_HEIGHT }}
              />
            </div>
          )}

          {/* ── Toolbar row ──────────────────────────────────────── */}
          <div className="flex items-center justify-between px-2.5 pb-2.5 pt-1 sm:px-4 sm:pb-3.5">
            {/* Left tools */}
            <div className="flex items-center gap-2 overflow-hidden">
              <IntentChip intent="tutoring" className="shrink-0 hidden sm:flex" />

              {contextScopeDisplay && (
                <button
                  type="button"
                  onClick={() => setShowContextDetails((prev) => !prev)}
                  className="flex max-w-42.5 items-center gap-1.5 rounded-full border border-border/40 bg-surface/50 px-2.5 py-1 text-[11px] font-semibold text-foreground/80 shadow-sm transition-colors hover:bg-raised sm:max-w-xs"
                  title={typeof contextScopeDisplay === 'string' ? contextScopeDisplay : undefined}
                  aria-expanded={showContextDetails}
                  aria-label="Toggle full context scope"
                >
                  <Library className="w-3.5 h-3.5 text-primary/70 shrink-0" />
                  {typeof contextScopeDisplay === 'string' ? (
                    <span className="truncate">{contextScopeDisplay}</span>
                  ) : (
                    contextScopeDisplay
                  )}
                </button>
              )}

              {/* Character count — shown when approaching limit */}
              {charCount > CHAR_SOFT_LIMIT * 0.6 && (
                <span
                  className={cn(
                    'text-[11px] font-semibold tabular-nums transition-colors tracking-wide ml-1',
                    isOverSoftLimit ? 'text-warning' : 'text-faint',
                  )}
                >
                  {charCount}/{CHAR_SOFT_LIMIT}
                </span>
              )}
            </div>

            {/* Right tools */}
            <div className="flex items-center gap-1.5">
              {/* Send / Mic toggle */}
              {canSend ? (
                <button
                  type="button"
                  onClick={handleSubmit}
                  className={cn(
                    'group flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full',
                    'bg-foreground text-background shadow-md',
                    'transition-all duration-300 ease-spring',
                    'hover:scale-105 active:scale-95',
                  )}
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4 sm:w-4.5 sm:h-4.5 ml-0.5" strokeWidth={2.5} />
                </button>
              ) : isLoading && onStop ? (
                /* Stop streaming button */
                <button
                  type="button"
                  onClick={onStop}
                  className={cn(
                    'flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full',
                    'bg-error/10 text-error ring-1 ring-error/20',
                    'transition-all duration-300 ease-spring',
                    'hover:bg-error/20 hover:scale-105 active:scale-95',
                  )}
                  aria-label="Stop streaming"
                  title="Stop generating"
                >
                  <StopCircle className="w-5 h-5 sm:w-5.5 sm:h-5.5" strokeWidth={2} />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onVoiceModeToggle}
                  className={cn(
                    'flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full',
                    'transition-all duration-300 ease-spring',
                    voiceMode
                      ? 'bg-foreground text-background shadow-md hover:scale-105 active:scale-95'
                      : 'bg-raised/80 text-muted hover:bg-surface hover:text-foreground active:scale-95',
                    'disabled:cursor-not-allowed disabled:opacity-40',
                  )}
                  aria-label={voiceMode ? 'Exit voice mode' : 'Activate voice mode'}
                  title={voiceMode ? 'Exit voice mode' : 'Switch to voice mode'}
                >
                  {voiceMode ? (
                    <MicOff className="w-4 h-4 sm:w-4.5 sm:h-4.5" strokeWidth={2.5} />
                  ) : (
                    <Mic className="w-4 h-4 sm:w-4.5 sm:h-4.5" strokeWidth={2.5} />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {showContextDetails && contextScopeText && (
          <div className="mx-2.5 mb-2.5 rounded-xl border border-border/60 bg-background/80 px-3 py-2 sm:mx-4 sm:mb-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">
                Context
              </p>
              <button
                type="button"
                onClick={() => setShowContextDetails(false)}
                className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-muted transition-colors hover:bg-raised hover:text-foreground"
              >
                Close
              </button>
            </div>
            <p className="mt-1 text-xs font-medium text-foreground/90">{contextScopeText}</p>
          </div>
        )}
      </div>
    </div>
  );
}
