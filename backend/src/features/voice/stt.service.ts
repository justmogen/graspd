/**
 * Speech-to-text via Groq Whisper.
 *
 * Cross-browser fallback STT for when Web Speech API is unavailable:
 * Firefox, older Android browsers, some Safari versions, and
 * any environment where the user denies browser mic access to the page.
 *
 * Model: whisper-large-v3-turbo
 *   - ~$0.004/min — essentially free at student tutoring scale
 *   - Handles Kenyan-accented English well
 *   - Also supports Swahili (pass language: 'sw')
 */

import { AppError } from '../../lib/AppError.ts';

const GROQ_STT_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';

export interface TranscriptResult {
  transcript: string;
  language: string;
}

/**
 * Transcribe an audio buffer using Groq Whisper.
 *
 * @param audioBuffer  Raw audio bytes (webm, ogg, mp4, wav)
 * @param mimeType     MIME type of the audio (e.g. 'audio/webm')
 * @param language     BCP-47 language hint, default 'en'
 */
export async function transcribeAudio(
  audioBuffer: Buffer,
  mimeType: string,
): Promise<TranscriptResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new AppError(500, 'INTERNAL_ERROR', 'GROQ_API_KEY is not configured.');
  }

  // Strip codec params — Groq only accepts the base MIME type
  // e.g. 'audio/webm;codecs=opus' → 'audio/webm'
  const baseMimeType = mimeType.split(';')[0]?.trim() ?? 'audio/webm';

  // Infer file extension from MIME type — Groq requires a recognizable extension
  const ext = baseMimeType.includes('webm')
    ? 'webm'
    : baseMimeType.includes('ogg')
      ? 'ogg'
      : baseMimeType.includes('mp4')
        ? 'mp4'
        : baseMimeType.includes('wav') || baseMimeType.includes('wave')
          ? 'wav'
          : 'webm'; // safe default

  const form = new FormData();
  // Uint8Array.from() creates a proper Uint8Array<ArrayBuffer> copy from the Node Buffer,
  // avoiding the SharedArrayBuffer type mismatch that Buffer<ArrayBufferLike> causes with Blob.
  const uint8 = new Uint8Array(audioBuffer);
  const blob = new Blob([uint8], { type: baseMimeType });
  console.log(`[stt] sending ${blob.size} bytes as ${baseMimeType} (ext: ${ext}) to Groq`);
  if (blob.size === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Audio file is empty — nothing to transcribe.');
  }
  form.append('file', blob, `audio.${ext}`);
  form.append('model', 'whisper-large-v3-turbo');
  // Intentionally omit 'language' — let Whisper auto-detect.
  // Kenyan students code-switch between English, Swahili, and Sheng;
  // forcing lang='en' degrades transcription quality significantly.
  form.append('response_format', 'json');

  const response = await fetch(GROQ_STT_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => 'unknown');
    console.error(`[stt] Groq Whisper error ${response.status}:`, errText);
    throw new AppError(502, 'PIPELINE_ERROR', `STT upstream error: ${response.status}`);
  }

  const data = (await response.json()) as { text?: string; language?: string };
  const transcript = data.text?.trim() ?? '';
  console.log(
    `[stt] transcript: "${transcript.slice(0, 80)}${transcript.length > 80 ? '…' : ''}" (lang: ${data.language ?? 'auto'})`,
  );
  return { transcript, language: data.language ?? 'auto' };
}
