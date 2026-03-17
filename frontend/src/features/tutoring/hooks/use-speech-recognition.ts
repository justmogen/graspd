/**
 * use-speech-recognition.ts — MediaRecorder → Groq Whisper STT hook.
 *
 * Records audio via MediaRecorder, analyses mic amplitude on the SAME stream,
 * then POSTs the blob to /api/voice/stt.
 *
 * Features:
 *  - Auto-stop via silence detection (VAD): stops recording after ~1.8s of silence
 *  - Tracks peak amplitude — skips transcription if no real speech detected
 *  - `abort()` stops recording without transcribing (used for close/cleanup)
 *  - Uses recorder.mimeType (actual format) when building the Blob
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { getAuthHeaders, BASE_URL } from '@/lib/api-client';

// ─── Constants ────────────────────────────────────────────────────────────────

/** Silence threshold (0–1). Below this = "silent". */
const SILENCE_THRESHOLD = 0.04;
/** Minimum amplitude peak to consider that real speech occurred. */
const SPEECH_PEAK_THRESHOLD = 0.08;
/** How long silence must last AFTER speech before auto-stopping (ms). */
const SILENCE_TIMEOUT_MS = 1800;
/** Max wait time for the user to start speaking before giving up (ms). */
const MAX_WAIT_FOR_SPEECH_MS = 15_000;
/** Minimum recording time to consider transcription worthwhile (ms). */
const MIN_TRANSCRIBE_MS = 800;
/** Minimum blob size to send to STT (bytes). */
const MIN_BLOB_SIZE = 3000;

// ─── Types ────────────────────────────────────────────────────────────────────

export type SpeechRecognitionError =
  | 'not-allowed'
  | 'audio-capture'
  | 'network'
  | 'aborted'
  | 'unknown';

export interface UseSpeechRecognitionReturn {
  isSupported: boolean;
  isListening: boolean;
  isProcessing: boolean;
  interimTranscript: string;
  finalTranscript: string;
  micAmplitude: number;
  error: SpeechRecognitionError | null;
  start: () => void;
  /** Stop recording and transcribe what was captured. */
  stop: () => void;
  /** Stop recording WITHOUT transcribing — use for cleanup/close. */
  abort: () => void;
  reset: () => void;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useSpeechRecognition(
  onFinalTranscript?: (text: string) => void,
): UseSpeechRecognitionReturn {
  const isSupported =
    typeof navigator !== 'undefined' &&
    typeof window.MediaRecorder !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia;

  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [finalTranscript, setFinalTranscript] = useState('');
  const [error, setError] = useState<SpeechRecognitionError | null>(null);
  const [micAmplitude, setMicAmplitude] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const onFinalRef = useRef(onFinalTranscript);
  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  });

  // Cleanup on unmount — release microphone if still held
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  // Amplitude + silence detection refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const silenceStartRef = useRef<number | null>(null);
  const recordStartRef = useRef<number>(0);
  /** Peak amplitude seen during this recording — used to detect "all silence". */
  const peakAmplitudeRef = useRef(0);
  /** True once the user has actually started speaking (amplitude crossed threshold). */
  const speechDetectedRef = useRef(false);
  /** When true, recorder.onstop skips transcription (abort/close). */
  const skipTranscribeRef = useRef(false);

  const stopAmplitude = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    audioCtxRef.current?.close().catch(() => null);
    audioCtxRef.current = null;
    silenceStartRef.current = null;
    setMicAmplitude(0);
  }, []);

  // ── Stop (declared early so startAmplitude can reference it) ──────────────

  const stop = useCallback(() => {
    skipTranscribeRef.current = false;
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    } else {
      stopAmplitude();
      setIsListening(false);
    }
  }, [stopAmplitude]);

  /** Abort recording — stops WITHOUT sending to STT. */
  const abort = useCallback(() => {
    skipTranscribeRef.current = true;
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    } else {
      stopAmplitude();
      setIsListening(false);
    }
  }, [stopAmplitude]);

  const stopRef = useRef(stop);
  useEffect(() => {
    stopRef.current = stop;
  });

  const startAmplitude = useCallback((stream: MediaStream) => {
    try {
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        const normalised = Math.min(avg / 128, 1);
        setMicAmplitude(normalised);

        // Track peak amplitude during recording
        if (normalised > peakAmplitudeRef.current) {
          peakAmplitudeRef.current = normalised;
        }

        const now = Date.now();
        const elapsed = now - recordStartRef.current;

        // Phase 1: Waiting for user to start speaking
        if (!speechDetectedRef.current) {
          if (normalised >= SPEECH_PEAK_THRESHOLD) {
            // Speech detected — switch to phase 2
            speechDetectedRef.current = true;
            silenceStartRef.current = null;
          } else if (elapsed > MAX_WAIT_FOR_SPEECH_MS) {
            // Waited too long with no speech — auto-stop
            stopRef.current();
            return;
          }
        }

        // Phase 2: Speech started — watch for silence to auto-stop
        if (speechDetectedRef.current) {
          if (normalised < SILENCE_THRESHOLD) {
            if (silenceStartRef.current === null) {
              silenceStartRef.current = now;
            } else if (now - silenceStartRef.current > SILENCE_TIMEOUT_MS) {
              stopRef.current();
              return;
            }
          } else {
            silenceStartRef.current = null;
          }
        }

        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // AudioContext not available — amplitude stays 0, no VAD
    }
  }, []);

  // ── Transcribe ────────────────────────────────────────────────────────────

  const transcribe = useCallback(async (blob: Blob) => {
    if (blob.size < MIN_BLOB_SIZE) {
      console.warn('[stt] blob too small, skipping', blob.size, 'bytes');
      setError('aborted');
      setIsProcessing(false);
      return;
    }

    setIsProcessing(true);

    try {
      const authHeaders = await getAuthHeaders();

      const form = new FormData();
      form.append('audio', blob, 'recording.webm');

      const res = await fetch(`${BASE_URL}/voice/stt`, {
        method: 'POST',
        headers: authHeaders,
        body: form,
      });

      if (!res.ok) {
        const body = await res.text().catch(() => '');
        console.error('[stt] server error', res.status, body);
        setError('network');
        return;
      }

      const data = (await res.json()) as { transcript?: string };
      const text = data.transcript?.trim() ?? '';
      if (text) {
        setFinalTranscript(text);
        onFinalRef.current?.(text);
      } else {
        setError('aborted');
      }
    } catch (err) {
      console.error('[stt] fetch error', err);
      setError('network');
    } finally {
      setIsProcessing(false);
    }
  }, []);

  // ── Start ─────────────────────────────────────────────────────────────────

  const start = useCallback(() => {
    if (!isSupported) return;
    setError(null);
    setFinalTranscript('');
    chunksRef.current = [];
    silenceStartRef.current = null;
    peakAmplitudeRef.current = 0;
    speechDetectedRef.current = false;
    skipTranscribeRef.current = false;

    navigator.mediaDevices
      .getUserMedia({ audio: true, video: false })
      .then((stream) => {
        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm')
            ? 'audio/webm'
            : MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')
              ? 'audio/ogg;codecs=opus'
              : MediaRecorder.isTypeSupported('audio/ogg')
                ? 'audio/ogg'
                : '';

        const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
        recorderRef.current = recorder;
        streamRef.current = stream;

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };

        recorder.onerror = () => {
          // Ensure tracks are released even if onstop never fires
          stream.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
          stopAmplitude();
          setIsListening(false);
          setError('audio-capture');
        };

        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
          stopAmplitude();
          setIsListening(false);

          // Skip transcription if aborted (close/cleanup)
          if (skipTranscribeRef.current) {
            skipTranscribeRef.current = false;
            return;
          }

          // Skip if no real speech was detected (peak amplitude too low)
          const recordDuration = Date.now() - recordStartRef.current;
          if (peakAmplitudeRef.current < SPEECH_PEAK_THRESHOLD) {
            setError('aborted');
            return;
          }

          // Skip if recording was too short
          if (recordDuration < MIN_TRANSCRIBE_MS) {
            setError('aborted');
            return;
          }

          const actualType = recorder.mimeType || mimeType || 'audio/webm';
          const blob = new Blob(chunksRef.current, { type: actualType });
          void transcribe(blob);
        };

        recorder.start();
        recordStartRef.current = Date.now();
        setIsListening(true);
        startAmplitude(stream);
      })
      .catch((err: unknown) => {
        const name = (err as Error).name ?? '';
        setError(
          name === 'NotAllowedError' || name === 'PermissionDeniedError'
            ? 'not-allowed'
            : 'audio-capture',
        );
      });
  }, [isSupported, transcribe, startAmplitude, stopAmplitude]);

  const reset = useCallback(() => {
    setFinalTranscript('');
    setError(null);
    setMicAmplitude(0);
  }, []);

  return {
    isSupported,
    isListening,
    isProcessing,
    interimTranscript: '',
    finalTranscript,
    micAmplitude,
    error,
    start,
    stop,
    abort,
    reset,
  };
}
