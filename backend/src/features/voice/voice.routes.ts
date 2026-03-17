/**
 * voice.routes.ts — Routes for TTS and STT voice features.
 *
 * All routes require auth so voice usage is always tied to a student session.
 * The /voices endpoint is public (no auth needed, returns static config).
 *
 * Registered at: /api/voice
 */

import { Router } from 'express';
import multer from 'multer';
import * as ctrl from './voice.controller.ts';
import { requireAuth } from '../../middleware/requireAuth.ts';

const SUPPORTED_AUDIO_TYPES = [
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/wav',
  'audio/wave',
  'audio/mpeg',
  'audio/mp3',
];

const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max — ~10 min of compressed audio
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    // Normalize before checking — browsers may include codec params
    // e.g. 'audio/webm;codecs=opus' → 'audio/webm'
    const base = file.mimetype.split(';')[0]?.trim() ?? file.mimetype;
    if (!SUPPORTED_AUDIO_TYPES.includes(base)) {
      cb(new Error(`Unsupported audio format: ${base}. Use webm, ogg, mp4, or wav.`));
      return;
    }
    cb(null, true);
  },
});

const router = Router();

// POST /api/voice/tts — text → MP3 audio stream
router.post('/tts', requireAuth, ctrl.tts);

// POST /api/voice/stt — audio file → transcript (Groq Whisper fallback)
router.post('/stt', requireAuth, audioUpload.single('audio'), ctrl.stt);

// GET /api/voice/voices — available TTS voice names (public)
router.get('/voices', ctrl.voices);

export default router;
