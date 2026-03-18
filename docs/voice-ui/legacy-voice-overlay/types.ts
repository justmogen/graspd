export type OverlayState = 'idle' | 'listening' | 'transcribing' | 'processing' | 'speaking';

export interface StateConfig {
  label: string;
  hint: string | null;
  orbGradient: string;
  glowColor: string;
}

export const STATE_CONFIG: Record<OverlayState, StateConfig> = {
  idle: {
    label: 'Tap to speak',
    hint: null,
    orbGradient: 'from-[#8b8ef8] via-primary to-[#2d1d7a]',
    glowColor: 'rgba(100,103,242,0.25)',
  },
  listening: {
    label: 'Listening…',
    hint: 'Tap orb or mic to stop',
    orbGradient: 'from-[#4ade80] via-accent-green to-[#14532d]',
    glowColor: 'rgba(34,197,94,0.3)',
  },
  transcribing: {
    label: 'Transcribing…',
    hint: null,
    orbGradient: 'from-primary via-accent-blue to-[#0c4a6e]',
    glowColor: 'rgba(56,189,248,0.25)',
  },
  processing: {
    label: 'Thinking…',
    hint: null,
    orbGradient: 'from-[#8b8ef8] via-primary to-[#2d1d7a]',
    glowColor: 'rgba(100,103,242,0.2)',
  },
  speaking: {
    label: 'Tutor is speaking…',
    hint: 'Tap to interrupt',
    orbGradient: 'from-[#8b8ef8] via-primary to-[#2d1d7a]',
    glowColor: 'rgba(100,103,242,0.35)',
  },
};

export const SPEECH_ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Microphone access denied — check browser settings.',
  'audio-capture': 'No microphone found.',
  network: 'Could not reach transcription service.',
  aborted: 'Recording was too short — please try again.',
  unknown: 'Microphone error.',
};
