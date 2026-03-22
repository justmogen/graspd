/**
 * voice.controller.ts — HTTP handlers for TTS and STT endpoints.
 *
 * POST /api/voice/tts   — convert text to MP3 audio stream
 * POST /api/voice/stt   — transcribe audio to text (Groq Whisper)
 * GET  /api/voice/voices — list available TTS voices
 */

import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { generateSpeech, VOICES } from './tts.service.ts';
import { transcribeAudio } from './stt.service.ts';
import { AppError } from '../../lib/AppError.ts';
import { sendValidationError } from '../../lib/validation-error.ts';

// ─── TTS

const TtsBodySchema = z.object({
  text: z.string().min(1).max(10_000),
  voiceId: z.string().optional(),
  speed: z.number().min(0.5).max(2.0).optional(),
});

/**
 * Request body: { text: string, voiceId?: string, speed?: number }
 * Response: audio/mpeg stream (MP3 bytes)
 *
 * The Groq audio stream is piped directly to the client — no buffering.
 * First audio bytes arrive in ~150–250ms.
 */
export async function tts(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = TtsBodySchema.safeParse(req.body);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid input');
      return;
    }

    const { text, voiceId, speed } = parsed.data;
    const { stream: audioStream, contentType } = await generateSpeech(text, {
      ...(voiceId !== undefined && { voiceId }),
      ...(speed !== undefined && { speed }),
    });

    res.setHeader('Content-Type', contentType);
    res.setHeader('Transfer-Encoding', 'chunked');
    res.setHeader('Cache-Control', 'no-store');

    // Pipe Node.js Readable stream directly to HTTP response
    audioStream.pipe(res);
    audioStream.on('error', (err) => next(err));
  } catch (err) {
    next(err);
  }
}

// ─── STT
/**
 * Request: multipart/form-data with field "audio" (audio file)
 * Query:   ?lang=en (BCP-47 language code, default "en")
 * Response: { transcript: string, language: string }
 */
export async function stt(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw AppError.badRequest('Audio file is required. Send as multipart field "audio".');
    }

    const result = await transcribeAudio(req.file.buffer, req.file.mimetype);

    res.json(result);
  } catch (err) {
    next(err);
  }
}

// ─── Voices ─────
/**
 * GET /api/voice/voices
 *
 * Returns the named voices available for TTS.
 * Frontend uses this to let users pick their tutor's voice.
 */
export function voices(_req: Request, res: Response) {
  res.json({ voices: VOICES });
}
