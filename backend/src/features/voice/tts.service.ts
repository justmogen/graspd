import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { Readable } from 'node:stream';
import { stripMarkdownForTts } from '../../lib/strip-markdown-for-tts.ts';
import { AppError } from '../../lib/AppError.ts';

/* ─── Voice catalogues ─────────────────────────────────────────── */

/** ElevenLabs premade voices — warm tutoring personality. */
export const VOICES = {
  default: 'EXAVITQu4vr4xnSDxMaL', // Bella
  male: 'pNInz6obpgDQGcFmaJgB', // Adam
  friendly: '21m00Tcm4TlvDq8ikWAM', // Rachel
  deep: 'yoZ06aMxZJJ28mfd3POQ', // Sam
} as const;

/** Groq Orpheus TTS voices. */
const GROQ_VOICES: Record<string, string> = {
  default: 'autumn',
  male: 'troy',
  friendly: 'diana',
  deep: 'daniel',
};

export type VoiceId = string;

export interface TtsOptions {
  voiceId?: VoiceId;
  speed?: number;
  style?: number;
}

/* ─── ElevenLabs client (lazy singleton) ───────────────────────── */

let _elClient: ElevenLabsClient | null = null;

function getElevenLabsClient(): ElevenLabsClient | null {
  if (_elClient) return _elClient;
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return null;
  _elClient = new ElevenLabsClient({ apiKey });
  return _elClient;
}

/* ─── Groq Orpheus TTS ─────────────────────────────────────────── */

const GROQ_TTS_URL = 'https://api.groq.com/openai/v1/audio/speech';
const GROQ_CHUNK_LIMIT = 190; // Orpheus max is 200 chars; leave room
const WAV_HEADER_SIZE = 44;

/** Split text into ≤maxLen chunks at sentence/word boundaries. */
function chunkText(text: string, maxLen: number): string[] {
  if (text.length <= maxLen) return [text];
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > 0) {
    if (remaining.length <= maxLen) {
      chunks.push(remaining);
      break;
    }
    // Find last sentence break within limit
    let cut = remaining.lastIndexOf('. ', maxLen);
    if (cut < 20) cut = remaining.lastIndexOf(' ', maxLen);
    if (cut < 20) cut = maxLen;
    chunks.push(remaining.slice(0, cut + 1).trim());
    remaining = remaining.slice(cut + 1).trim();
  }
  return chunks;
}

/** Build a WAV header for raw PCM data. */
function wavHeader(dataSize: number, sampleRate = 24000, channels = 1, bitsPerSample = 16): Buffer {
  const header = Buffer.alloc(WAV_HEADER_SIZE);
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return header;
}

async function groqTtsChunk(apiKey: string, text: string, voice: string): Promise<Buffer> {
  const res = await fetch(GROQ_TTS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'canopylabs/orpheus-v1-english',
      input: text,
      voice,
      response_format: 'wav',
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => 'unknown');
    console.error(`[tts] Groq TTS error ${res.status}:`, errText);
    throw new AppError(502, 'PIPELINE_ERROR', `Groq TTS error: ${res.status}`);
  }

  return Buffer.from(await res.arrayBuffer());
}

async function groqTts(
  text: string,
  voice: string,
): Promise<{ stream: Readable; contentType: string }> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new AppError(500, 'INTERNAL_ERROR', 'GROQ_API_KEY is not configured.');

  const chunks = chunkText(text, GROQ_CHUNK_LIMIT);
  console.log(
    `[tts] Groq Orpheus: voice=${voice}, ${chunks.length} chunk(s), text="${text.slice(0, 60)}…"`,
  );

  // Fetch all chunks
  const wavBuffers = await Promise.all(chunks.map((c) => groqTtsChunk(apiKey, c, voice)));

  // Concatenate: strip WAV headers from all, build one proper WAV
  const pcmParts = wavBuffers.map((buf) => buf.subarray(WAV_HEADER_SIZE));
  const totalPcmSize = pcmParts.reduce((sum, p) => sum + p.length, 0);
  const header = wavHeader(totalPcmSize);

  console.log(
    `[tts] Groq TTS complete: ${totalPcmSize + WAV_HEADER_SIZE} bytes (${chunks.length} chunks)`,
  );
  return {
    stream: Readable.from(Buffer.concat([header, ...pcmParts])),
    contentType: 'audio/wav',
  };
}

/* ─── ElevenLabs TTS ───────────────────────────────────────────── */

async function elevenLabsTts(
  text: string,
  voiceId: string,
  style: number,
): Promise<{ stream: Readable; contentType: string }> {
  const client = getElevenLabsClient();
  if (!client) throw new Error('ElevenLabs not configured');

  console.log(`[tts] ElevenLabs: voice=${voiceId}, text="${text.slice(0, 60)}…"`);

  const audioStream = await client.textToSpeech.stream(voiceId, {
    text,
    modelId: 'eleven_multilingual_v2',
    outputFormat: 'mp3_44100_128',
    voiceSettings: {
      stability: 0.5,
      similarityBoost: 0.75,
      style,
      useSpeakerBoost: true,
    },
  });

  const readable = new Readable({ read() {} });

  void (async () => {
    try {
      let bytes = 0;
      for await (const chunk of audioStream) {
        readable.push(chunk);
        bytes += chunk.length;
      }
      console.log(`[tts] ElevenLabs stream complete: ${bytes} bytes`);
      readable.push(null);
    } catch (err) {
      console.error(`[tts] ElevenLabs stream error:`, err instanceof Error ? err.message : err);
      readable.destroy(err instanceof Error ? err : new Error(String(err)));
    }
  })();

  return { stream: readable, contentType: 'audio/mpeg' };
}

/* ─── Public: generate speech with automatic fallback ──────────── */

export interface SpeechResult {
  stream: Readable;
  contentType: string;
}

/**
 * Generate speech — tries ElevenLabs first, falls back to Groq Orpheus TTS.
 */
export async function generateSpeech(
  rawText: string,
  options: TtsOptions = {},
): Promise<SpeechResult> {
  const clean = stripMarkdownForTts(rawText);
  if (!clean) {
    throw new AppError(400, 'VALIDATION_ERROR', 'No speakable content after stripping markdown.');
  }

  const style = options.style ?? 0.3;

  // Try ElevenLabs first
  if (getElevenLabsClient()) {
    try {
      const voiceId = options.voiceId ?? VOICES.default;
      return await elevenLabsTts(clean, voiceId, style);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'unknown';
      console.warn(`[tts] ElevenLabs failed, falling back to Groq: ${msg}`);
      _elClient = null;
    }
  }

  // Fallback: Groq Orpheus TTS
  const groqVoice = GROQ_VOICES[options.voiceId ?? 'default'] ?? GROQ_VOICES.default!;
  return groqTts(clean, groqVoice);
}
