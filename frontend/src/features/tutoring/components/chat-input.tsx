import { useState, useRef, useCallback } from 'react';

import { IntentChip } from '@/components/ui/intent-chip';
import { cn } from '@/lib/cn';

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading?: boolean;
  className?: string;
}

export function ChatInput({ onSend, isLoading = false, className }: ChatInputProps) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setValue('');
    inputRef.current?.focus();
  }, [value, isLoading, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className={cn('absolute bottom-6 left-1/2 w-[85%] max-w-2xl -translate-x-1/2', className)}>
      <div
        className={cn(
          'glass-panel-heavy flex items-center gap-3 rounded-full py-2 pl-4 pr-2 shadow-float',
          'transition-colors focus-within:border-primary/40',
        )}
      >
        {/* Intent indicator */}
        <IntentChip intent="tutoring" />

        {/* Text input */}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Reply to AI Tutor..."
          disabled={isLoading}
          className="min-w-0 flex-1 border-none bg-transparent px-2 text-sm text-foreground placeholder:text-faint focus:outline-none focus:ring-0"
        />

        {/* Attachment (placeholder) */}
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-raised hover:text-foreground"
          aria-label="Attach file"
        >
          <span className="material-symbols-outlined text-lg">attach_file</span>
        </button>

        {/* Send / Mic button */}
        {value.trim() ? (
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-inverse shadow-glow transition-all hover:shadow-lg disabled:opacity-50"
            aria-label="Send message"
          >
            <span className="material-symbols-outlined text-lg">send</span>
          </button>
        ) : (
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-inverse shadow-glow transition-all hover:shadow-lg"
            aria-label="Voice input"
          >
            <span className="material-symbols-outlined text-lg">mic</span>
          </button>
        )}
      </div>
    </div>
  );
}
