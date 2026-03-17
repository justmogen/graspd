import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/shallow';
import { AnimatePresence, motion } from 'framer-motion';
import { Mic, Square, X } from 'lucide-react';

import { cn } from '@/lib/cn';
import { useTutoringStore } from '../../store/tutoring-store';
import { useSpeechRecognition } from '../../hooks/use-speech-recognition';
import { useTtsPlayback } from '../../hooks/use-tts-playback';
import { ThinkingBar, VolumeBars } from './voice-ambient-ui';

type HudState = 'idle' | 'listening' | 'transcribing' | 'processing' | 'speaking';

const ERROR_LABELS: Record<string, string> = {
  'not-allowed': 'Microphone access denied — check browser settings.',
  'audio-capture': 'No microphone found.',
  network: 'Could not reach transcription service.',
  aborted: 'Too short — try again.',
  unknown: 'Microphone error.',
};

const STATUS_LABELS: Record<HudState, string> = {
  idle: 'Ask Graspd…',
  listening: 'Listening…',
  transcribing: 'Transcribing…',
  processing: 'Thinking…',
  speaking: 'Speaking…',
};

interface VoiceAmbientHudProps {
  onClose: () => void;
}

export function VoiceAmbientHud({ onClose }: VoiceAmbientHudProps) {
  const [localState, setLocalState] = useState<HudState>('idle');
  const [studentText, setStudentText] = useState('');
  const [ttsError, setTtsError] = useState<string | null>(null);

  const { isStreaming, sendMessage, messages } = useTutoringStore(
    useShallow((s) => ({
      isStreaming: s.isStreaming,
      sendMessage: s.sendMessage,
      messages: s.messages,
    })),
  );

  const tts = useTtsPlayback();
  const prevStreamingRef = useRef(isStreaming);
  const hasSpokenRef = useRef(false);

  // Stable refs — synced after render to avoid React 19 "refs during render" error
  const ttsRef = useRef(tts);
  useEffect(() => {
    ttsRef.current = tts;
  });

  const latestAssistantContent = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i]?.role === 'assistant' && messages[i]?.content) {
        return messages[i].content;
      }
    }
    return '';
  }, [messages]);

  const handleFinalTranscript = useCallback(
    (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      setStudentText(cleaned);
      setLocalState('processing');
      hasSpokenRef.current = false;
      void sendMessage(cleaned);
    },
    [sendMessage],
  );

  const stt = useSpeechRecognition(handleFinalTranscript);

  const sttRef = useRef(stt);
  useEffect(() => {
    sttRef.current = stt;
  });

  const startListening = useCallback(() => {
    const s = sttRef.current;
    if (!s.isSupported) return;
    s.reset();
    setStudentText('');
    setTtsError(null);
    setLocalState('listening');
    s.start();
  }, []);

  // Auto-speak when streaming finishes, then auto-listen for follow-up
  useEffect(() => {
    const wasStreaming = prevStreamingRef.current;
    prevStreamingRef.current = isStreaming;

    if (wasStreaming && !isStreaming && !hasSpokenRef.current) {
      if (!latestAssistantContent) {
        setTimeout(() => setLocalState('idle'), 0);
        return;
      }
      hasSpokenRef.current = true;
      void ttsRef.current
        .speak(latestAssistantContent)
        .then(() => {
          hasSpokenRef.current = false;
          // Auto-continue: start listening for follow-up
          startListening();
        })
        .catch((err: unknown) => {
          setTtsError(err instanceof Error ? err.message : 'Playback error');
          setLocalState('idle');
          hasSpokenRef.current = false;
        });
    }
  }, [isStreaming, latestAssistantContent, startListening]);

  // Reset on STT error
  useEffect(() => {
    if (stt.error) {
      setTimeout(() => setLocalState('idle'), 0);
    }
  }, [stt.error]);

  // Cleanup on unmount only — abort (don't transcribe) when closing
  useEffect(() => {
    return () => {
      ttsRef.current.interrupt();
      sttRef.current.abort();
    };
  }, []);

  // ── Derived state ──────────────────────────────────────────

  const displayState: HudState =
    tts.state === 'loading' || tts.state === 'playing'
      ? 'speaking'
      : stt.isProcessing
        ? 'transcribing'
        : isStreaming
          ? 'processing'
          : stt.isListening
            ? 'listening'
            : localState;

  const sttErrorMsg = stt.error ? (ERROR_LABELS[stt.error] ?? ERROR_LABELS.unknown) : null;
  const errorMessage = sttErrorMsg ?? ttsError;
  const micAmp = Number.isFinite(stt.micAmplitude) ? stt.micAmplitude : 0;
  const ttsAmp = Number.isFinite(tts.amplitude) ? tts.amplitude : 0;
  const caption =
    displayState === 'processing' || displayState === 'speaking' ? latestAssistantContent : '';
  const isBusy = displayState === 'transcribing' || displayState === 'processing';
  const expanded = displayState !== 'idle';

  // ── Actions ────────────────────────────────────────────────

  const handlePrimaryAction = useCallback(() => {
    const t = ttsRef.current;
    if (t.state === 'loading' || t.state === 'playing') {
      t.interrupt();
      startListening();
      return;
    }
    if (displayState === 'listening') {
      setLocalState('transcribing');
      sttRef.current.stop();
      return;
    }
    if (displayState === 'idle') {
      startListening();
    }
  }, [displayState, startListening]);

  const handleClose = useCallback(() => {
    ttsRef.current.interrupt();
    sttRef.current.abort();
    onClose();
  }, [onClose]);

  // ── Render ────────────────────────────────────────────────

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-220 flex justify-center px-4 sm:bottom-6">
      <motion.section
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className={cn(
          'pointer-events-auto overflow-hidden rounded-2xl border border-border',
          'bg-surface/95 shadow-float backdrop-blur-xl',
          'transition-[max-width] duration-300 ease-out',
          expanded ? 'w-full max-w-xl' : 'w-full max-w-sm',
        )}
        role="complementary"
        aria-label="Voice assistant"
      >
        {/* ── Main row ────────────────────────────────── */}
        <div className="flex items-center gap-3 px-4 py-3">
          {/* Orb */}
          <motion.button
            type="button"
            onClick={handlePrimaryAction}
            disabled={isBusy}
            whileTap={{ scale: 0.9 }}
            className={cn(
              'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full',
              'transition-colors duration-200',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
              displayState === 'listening'
                ? 'bg-accent-coral text-white'
                : 'bg-primary text-white hover:bg-primary-hover',
              isBusy && 'cursor-not-allowed opacity-50',
            )}
            aria-label={
              displayState === 'listening'
                ? 'Stop recording'
                : displayState === 'speaking'
                  ? 'Interrupt and ask follow-up'
                  : 'Start voice input'
            }
          >
            {/* Idle breathing pulse */}
            {displayState === 'idle' && (
              <motion.span
                className="absolute inset-0 rounded-full bg-primary/20"
                animate={{ scale: [1, 1.35, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                aria-hidden="true"
              />
            )}
            {/* Listening amplitude ring */}
            {displayState === 'listening' && (
              <motion.span
                className="absolute -inset-0.5 rounded-full border-2 border-accent-coral/30"
                animate={{ scale: 1 + micAmp * 0.35 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                aria-hidden="true"
              />
            )}
            {/* Speaking amplitude ring */}
            {displayState === 'speaking' && (
              <motion.span
                className="absolute -inset-0.5 rounded-full border-2 border-primary/30"
                animate={{ scale: 1 + ttsAmp * 0.3 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                aria-hidden="true"
              />
            )}

            {displayState === 'listening' ? (
              <Square size={16} aria-hidden />
            ) : (
              <Mic size={18} aria-hidden />
            )}
          </motion.button>

          {/* Center text + visualizer */}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">
              {STATUS_LABELS[displayState]}
            </p>
            <div className="mt-1 h-5">
              {isBusy ? (
                <ThinkingBar />
              ) : displayState === 'listening' ? (
                <VolumeBars amplitude={micAmp} />
              ) : displayState === 'speaking' ? (
                <VolumeBars amplitude={ttsAmp} />
              ) : (
                <p className="truncate text-xs text-muted">Tap to speak</p>
              )}
            </div>
          </div>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-1.5">
            <AnimatePresence>
              {displayState === 'speaking' && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  onClick={() => {
                    ttsRef.current.interrupt();
                    setLocalState('idle');
                  }}
                  className="h-8 rounded-full border border-border px-3 text-xs font-medium text-foreground transition-colors hover:bg-raised"
                >
                  Stop
                </motion.button>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={handleClose}
              className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-raised hover:text-foreground"
              aria-label="Close voice mode"
            >
              <X size={16} aria-hidden />
            </button>
          </div>
        </div>

        {/* ── Expanded caption ────────────────────────── */}
        <AnimatePresence>
          {(errorMessage || (expanded && (studentText || caption))) && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="overflow-hidden"
            >
              <div className="border-t border-border/50 px-4 py-2.5">
                {errorMessage ? (
                  <p className="text-xs text-error">{errorMessage}</p>
                ) : caption ? (
                  <p className="line-clamp-3 text-xs leading-relaxed text-muted">{caption}</p>
                ) : studentText ? (
                  <p className="text-xs text-foreground/80">&ldquo;{studentText}&rdquo;</p>
                ) : null}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Browser not supported */}
        {!stt.isSupported && (
          <div className="border-t border-border/50 px-4 py-2">
            <p className="text-xs text-error">Voice recording is unavailable in this browser.</p>
          </div>
        )}
      </motion.section>
    </div>
  );
}
