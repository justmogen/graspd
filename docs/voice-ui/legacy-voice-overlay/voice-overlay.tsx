/**
 * VoiceOverlay — Gemini-style voice mode modal.
 *
 * Layout:
 *   Header  — Logo + "Voice Mode" | session pill | Exit
 *   Main    — 3D animated orb + status label + waveform dots + transcript preview
 *   Footer  — Frosted glass controls: mic button | speaker/interrupt | switch to text
 *
 * State machine (displayState):
 *   idle         → tap orb/mic to begin
 *   listening    → recording; tap orb/stop to stop
 *   transcribing → Whisper processing (derived from stt.isProcessing)
 *   processing   → LLM generating reply
 *   speaking     → ElevenLabs playing (derived from tts.state)
 *
 * Mobile  (< md): full-screen sheet
 * Desktop (≥ md): 480px centered modal, chat canvas visible in background
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { cn } from '@/lib/cn';
import { useSpeechRecognition } from '../../hooks/use-speech-recognition';
import { useTtsPlayback } from '../../hooks/use-tts-playback';
import { useTutoringStore } from '../../store/tutoring-store';
import { useShallow } from 'zustand/shallow';
import { Orb, WaveformDots } from './orb';
import { STATE_CONFIG, SPEECH_ERROR_MESSAGES } from './types';
import type { OverlayState } from './types';

interface VoiceOverlayProps {
  onClose: () => void;
}

export function VoiceOverlay({ onClose }: VoiceOverlayProps) {
  const [overlayState, setOverlayState] = useState<OverlayState>('idle');
  const [transcriptPreview, setTranscriptPreview] = useState('');
  const [ttsError, setTtsError] = useState<string | null>(null);

  const { isStreaming, sendMessage, messages, subject, activeSubStrandLabel, activeStrandLabel } =
    useTutoringStore(
      useShallow((s) => ({
        isStreaming: s.isStreaming,
        sendMessage: s.sendMessage,
        messages: s.messages,
        subject: s.subject,
        activeSubStrandLabel: s.activeSubStrandLabel,
        activeStrandLabel: s.activeStrandLabel,
      })),
    );

  const tts = useTtsPlayback();
  const prevIsStreamingRef = useRef(isStreaming);
  const hasSpokenRef = useRef(false);

  // ── STT callback ─────────────────────────────────────────────────────────

  const handleFinalTranscript = useCallback(
    (text: string) => {
      setTranscriptPreview(text);
      setOverlayState('processing');
      hasSpokenRef.current = false;
      void sendMessage(text);
    },
    [sendMessage],
  );

  const stt = useSpeechRecognition(handleFinalTranscript);

  // ── Auto-speak when LLM stream ends ──────────────────────────────────────
  // No synchronous setState — tts.state drives 'speaking' via displayState.

  useEffect(() => {
    const wasStreaming = prevIsStreamingRef.current;
    prevIsStreamingRef.current = isStreaming;

    if (wasStreaming && !isStreaming && !hasSpokenRef.current) {
      const lastMsg = messages.at(-1);
      if (lastMsg?.role === 'assistant' && lastMsg.content) {
        hasSpokenRef.current = true;
        const content = lastMsg.content;
        void tts
          .speak(content)
          .then(() => {
            setOverlayState('idle');
            setTranscriptPreview('');
            hasSpokenRef.current = false;
          })
          .catch((err: unknown) => {
            setTtsError((err as Error).message ?? 'Playback error');
            setOverlayState('idle');
            hasSpokenRef.current = false;
          });
      }
    }
  }, [isStreaming, messages, tts]);

  // STT error → reset to idle (deferred out of effect body)
  useEffect(() => {
    if (!stt.error) return;
    const id = setTimeout(() => setOverlayState('idle'), 0);
    return () => clearTimeout(id);
  }, [stt.error]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      tts.interrupt();
      stt.stop();
    };
  }, [tts, stt]);

  // ── Orb tap / mic button ──────────────────────────────────────────────────

  const handleOrbTap = useCallback(() => {
    if (tts.state === 'playing' || tts.state === 'loading') {
      tts.interrupt();
      setOverlayState('idle');
      return;
    }
    if (overlayState === 'listening') {
      setOverlayState('transcribing'); // immediate visual feedback
      stt.stop();
      return;
    }
    if (overlayState === 'idle') {
      if (!stt.isSupported) return;
      stt.reset();
      setTranscriptPreview('');
      setTtsError(null);
      setOverlayState('listening');
      stt.start();
    }
  }, [overlayState, stt, tts]);

  const handleClose = useCallback(() => {
    tts.interrupt();
    stt.stop();
    onClose();
  }, [tts, stt, onClose]);

  // ── Derived display state ─────────────────────────────────────────────────
  // Priority: TTS speaking > STT transcribing > user-driven overlayState

  const displayState: OverlayState =
    tts.state === 'loading' || tts.state === 'playing'
      ? 'speaking'
      : stt.isProcessing
        ? 'transcribing'
        : overlayState;

  const displayConfig = STATE_CONFIG[displayState];
  const sttErrorMsg = stt.error
    ? (SPEECH_ERROR_MESSAGES[stt.error] ?? SPEECH_ERROR_MESSAGES['unknown'])
    : null;

  const sessionLabel = [
    subject.charAt(0).toUpperCase() + subject.slice(1),
    activeSubStrandLabel ?? activeStrandLabel,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      {/* Backdrop — click outside to close */}
      <div
        className="fixed inset-0 z-200 bg-black/60 backdrop-blur-sm"
        aria-hidden="true"
        onClick={handleClose}
      />

      {/*
        Mobile  (< md): full-screen sheet
        Desktop (≥ md): centered modal card 480px wide
      */}
      <div
        className={cn(
          'fixed z-201 flex flex-col text-white',
          'animate-[scale-in_200ms_cubic-bezier(0.16,1,0.3,1)]',
          'inset-0',
          'md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2',
          'md:w-120 md:max-h-[92dvh] md:rounded-3xl md:overflow-hidden',
        )}
        style={{ background: 'radial-gradient(circle at 50% 35%, #1a1c40 0%, #0c0d1f 100%)' }}
        role="dialog"
        aria-modal="true"
        aria-label="Voice mode"
      >
        {/* ── Header ─────────────────────────────────────────────────────── */}
        <header className="relative flex items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
          {/* Logo + label */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white sm:h-8 sm:w-8">
              <span className="font-display text-lg font-bold leading-none text-[#0c0d1f] sm:text-xl">
                G
              </span>
            </div>
            <span className="font-display text-sm font-semibold tracking-tight text-white/90 sm:text-base">
              Voice Mode
            </span>
          </div>

          {/* Session pill — hidden on xs */}
          <div className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 sm:block">
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-1.5 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-accent-green" />
              <span className="max-w-45 truncate text-sm font-medium text-white/90">
                {sessionLabel}
              </span>
            </div>
          </div>

          {/* Exit */}
          <button
            type="button"
            onClick={handleClose}
            className="text-xs font-medium text-white/50 transition-colors hover:text-white sm:text-sm"
          >
            Exit
          </button>
        </header>

        {/* ── Main: orb + status ─────────────────────────────────────────── */}
        <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-8 gap-6">
          <Orb
            state={displayState}
            config={displayConfig}
            amplitude={tts.amplitude}
            micAmplitude={stt.micAmplitude}
            onClick={handleOrbTap}
          />

          <div className="flex flex-col items-center gap-3">
            <p className="font-display text-xl font-semibold text-white/90 select-none sm:text-2xl">
              {displayConfig.label}
            </p>

            <WaveformDots active={displayState === 'listening' || displayState === 'speaking'} />

            {transcriptPreview && displayState !== 'idle' && (
              <p className="max-w-xs text-center text-sm italic text-white/45 select-none px-4">
                &ldquo;{transcriptPreview}&rdquo;
              </p>
            )}

            {displayConfig.hint && (
              <p className="text-xs text-white/30 select-none">{displayConfig.hint}</p>
            )}

            {(sttErrorMsg ?? ttsError) && (
              <p className="max-w-xs text-center text-sm text-accent-coral select-none px-4">
                {sttErrorMsg ?? ttsError}
              </p>
            )}

            {!stt.isSupported && overlayState === 'idle' && (
              <p className="max-w-xs text-center text-xs text-white/35 select-none px-4">
                Microphone recording unavailable in this browser.
              </p>
            )}
          </div>
        </main>

        {/* ── Footer controls ────────────────────────────────────────────── */}
        <footer className="w-full px-4 pb-8 sm:px-6 sm:pb-10">
          <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 backdrop-blur-xl sm:px-6 sm:py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                {/* Mic / stop button */}
                <button
                  type="button"
                  title={displayState === 'listening' ? 'Stop recording' : 'Start speaking'}
                  onClick={handleOrbTap}
                  disabled={displayState === 'transcribing' || displayState === 'processing'}
                  className={cn(
                    'flex h-11 w-11 items-center justify-center rounded-full transition-all duration-150',
                    displayState === 'listening'
                      ? 'bg-accent-green text-white shadow-[0_0_16px_rgba(34,197,94,0.4)]'
                      : 'bg-white/10 text-white/70 hover:bg-white/20',
                    (displayState === 'transcribing' || displayState === 'processing') &&
                      'cursor-not-allowed opacity-40',
                  )}
                >
                  {displayState === 'listening' ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    </svg>
                  ) : (
                    <svg
                      width="20"
                      height="20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-20a3 3 0 00-3 3v8a3 3 0 006 0V5a3 3 0 00-3-3z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>

                {/* Speaker / interrupt button */}
                <button
                  type="button"
                  title={displayState === 'speaking' ? 'Interrupt tutor' : 'Speaker'}
                  onClick={() => {
                    if (tts.state === 'playing' || tts.state === 'loading') {
                      tts.interrupt();
                      setOverlayState('idle');
                    }
                  }}
                  className={cn(
                    'flex h-11 w-11 items-center justify-center rounded-full transition-all duration-150',
                    displayState === 'speaking'
                      ? 'bg-primary text-white shadow-[0_0_16px_rgba(100,103,242,0.5)]'
                      : 'bg-white/10 text-white/70 hover:bg-white/20',
                  )}
                >
                  <svg
                    width="20"
                    height="20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>

              {/* Switch to text mode */}
              <button
                type="button"
                onClick={handleClose}
                className="flex items-center gap-2 text-sm font-medium text-white/50 transition-colors duration-150 hover:text-white"
              >
                <svg
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Switch to text mode
              </button>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
