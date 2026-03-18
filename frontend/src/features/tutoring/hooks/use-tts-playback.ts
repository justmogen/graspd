/**
 * use-tts-playback.ts — Text-to-speech playback via /api/voice/tts.
 *
 * Fetches MP3 audio from the backend (ElevenLabs → Groq TTS fallback)
 * and plays it via HTMLAudioElement with Web Audio amplitude analysis.
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { stripMarkdownForTts, chunkForTts } from '@/lib/strip-markdown-for-tts';
import { getAuthHeaders, BASE_URL } from '@/lib/api-client';

// ─── Types ────────────────────────────────────────────────────────────────────

export type TtsState = 'idle' | 'loading' | 'playing' | 'error';

export interface UseTtsPlaybackReturn {
  state: TtsState;
  /** 0–1 normalised amplitude — use to animate the orb */
  amplitude: number;
  error: string | null;
  speak: (text: string, voiceId?: string) => Promise<void>;
  interrupt: () => void;
}

// ─── Browser SpeechSynthesis fallback ─────────────────────────────────────────

/** Last-resort TTS via browser's built-in speech synthesis. Free, always available. */
function browserSpeak(text: string): Promise<void> {
  return new Promise((resolve, reject) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    // Prefer an English voice
    const voices = window.speechSynthesis.getVoices();
    const english = voices.find((v) => v.lang.startsWith('en') && v.localService);
    if (english) utterance.voice = english;
    utterance.onend = () => resolve();
    utterance.onerror = (e) => reject(new Error(e.error ?? 'SpeechSynthesis error'));
    window.speechSynthesis.speak(utterance);
  });
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useTtsPlayback(): UseTtsPlaybackReturn {
  const [state, setState] = useState<TtsState>('idle');
  const [amplitude, setAmplitude] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      audioCtxRef.current?.close().catch(() => null);
    };
  }, []);

  const interrupt = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;

    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      URL.revokeObjectURL(audio.src);
      audio.src = '';
      audioRef.current = null;
    }

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (mountedRef.current) {
      setState('idle');
      setAmplitude(0);
    }
  }, []);

  const connectAnalyser = useCallback((audio: HTMLAudioElement) => {
    try {
      const ctx = audioCtxRef.current ?? new AudioContext();
      audioCtxRef.current = ctx;

      // Disconnect previous source node to prevent audio graph leaks
      if (sourceNodeRef.current) {
        sourceNodeRef.current.disconnect();
        sourceNodeRef.current = null;
      }

      const source = ctx.createMediaElementSource(audio);
      sourceNodeRef.current = source;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!mountedRef.current) return;
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setAmplitude(Math.min(avg / 128, 1));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // AudioContext not supported — amplitude stays at 0
    }
  }, []);

  const fetchAndPlay = useCallback(
    async (chunk: string, voiceId: string | undefined, signal: AbortSignal): Promise<void> => {
      const authHeaders = await getAuthHeaders();

      const response = await fetch(`${BASE_URL}/voice/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ text: chunk, ...(voiceId ? { voiceId } : {}) }),
        signal,
      });

      if (!response.ok) {
        throw new Error(`TTS request failed: ${response.status}`);
      }

      const blob = await response.blob();
      if (signal.aborted) return;

      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;

      connectAnalyser(audio);

      await new Promise<void>((resolve, reject) => {
        audio.onended = () => {
          URL.revokeObjectURL(url);
          if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          setAmplitude(0);
          resolve();
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error('Audio playback failed'));
        };
        signal.addEventListener('abort', () => {
          audio.pause();
          URL.revokeObjectURL(url);
          resolve();
        });
        audio.play().catch(reject);
      });
    },
    [connectAnalyser],
  );

  const speak = useCallback(
    async (text: string, voiceId?: string): Promise<void> => {
      interrupt();

      const clean = stripMarkdownForTts(text);
      if (!clean) return;

      const chunks = chunkForTts(clean, 4000);
      const controller = new AbortController();
      abortRef.current = controller;

      if (mountedRef.current) {
        setState('loading');
        setError(null);
      }

      try {
        for (const chunk of chunks) {
          if (controller.signal.aborted) break;
          if (mountedRef.current) setState('playing');
          await fetchAndPlay(chunk, voiceId, controller.signal);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        console.warn(
          '[tts] server TTS failed, trying browser fallback:',
          err instanceof Error ? err.message : err,
        );

        // Browser SpeechSynthesis fallback — free, always available
        if ('speechSynthesis' in window) {
          try {
            if (mountedRef.current) setState('playing');
            await browserSpeak(clean);
          } catch {
            const msg = err instanceof Error ? err.message : 'TTS playback failed';
            if (mountedRef.current) {
              setError(msg);
              setState('error');
            }
            return;
          }
        } else {
          const msg = err instanceof Error ? err.message : 'TTS playback failed';
          if (mountedRef.current) {
            setError(msg);
            setState('error');
          }
          return;
        }
      }

      if (mountedRef.current) {
        setState('idle');
        setAmplitude(0);
      }
    },
    [interrupt, fetchAndPlay],
  );

  return { state, amplitude, error, speak, interrupt };
}
