/**
 * orb.tsx — 3D animated orb and waveform dots for the Voice modal.
 *
 * Orb         — 3D sphere with dual orbital rings, glow halo, specular highlights
 * WaveformDots — 5 bouncing dots shown below the orb while listening/speaking
 */

import { cn } from '@/lib/cn';
import type { OverlayState, StateConfig } from './types';

// ─── Orb ─────────────────────────────────────────────────────────────────────

interface OrbProps {
  state: OverlayState;
  config: StateConfig;
  amplitude: number; // 0–1 TTS amplitude
  micAmplitude: number; // 0–1 mic amplitude
  onClick: () => void;
}

export function Orb({ state, config, amplitude, micAmplitude, onClick }: OrbProps) {
  const liveAmplitude = state === 'speaking' ? amplitude : state === 'listening' ? micAmplitude : 0;
  const orbScale = 1 + liveAmplitude * 0.18;
  const ringScale = 1 + liveAmplitude * 0.12;
  const isSpinning = state === 'transcribing' || state === 'processing';

  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex h-70 w-70 shrink-0 items-center justify-center rounded-full focus:outline-none sm:h-90 sm:w-90 md:h-105 md:w-105"
      aria-label={
        state === 'listening'
          ? 'Stop recording'
          : state === 'speaking'
            ? 'Interrupt tutor'
            : 'Start speaking'
      }
    >
      {/* Outer rotating ring */}
      <span
        className={cn(
          'absolute h-70 w-70 rounded-full border border-white/5 sm:h-90 sm:w-90 md:h-105 md:w-105',
          isSpinning
            ? 'animate-[spin-slow_6s_linear_infinite]'
            : 'animate-[spin-slow_22s_linear_infinite]',
        )}
        style={{ transform: `scale(${ringScale})` }}
      >
        <span className="absolute left-1/2 top-0 h-1 w-1 -translate-x-1/2 rounded-full bg-white/25" />
      </span>

      {/* Inner counter-rotating ring */}
      <span
        className={cn(
          'absolute h-57.5 w-57.5 rounded-full border border-white/10 sm:h-75 sm:w-75 md:h-90 md:w-90',
          isSpinning
            ? 'animate-[spin-slow-reverse_9s_linear_infinite]'
            : 'animate-[spin-slow-reverse_28s_linear_infinite]',
        )}
        style={{ transform: `scale(${ringScale})` }}
      >
        <span
          className="absolute bottom-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full"
          style={{ backgroundColor: config.glowColor }}
        />
      </span>

      {/* Glow halo */}
      <span
        className="absolute h-45 w-45 rounded-full blur-3xl animate-[orb-glow-pulse_4s_ease-in-out_infinite] sm:h-60 sm:w-60 md:h-75 md:w-75"
        style={{
          backgroundColor: config.glowColor,
          transform: `scale(${orbScale})`,
        }}
      />

      {/* 3D sphere */}
      <span
        className={cn(
          'relative h-40 w-40 overflow-hidden rounded-full transition-transform duration-75 sm:h-52.5 sm:w-52.5 md:h-65 md:w-65',
          isSpinning && 'animate-[spin-slow_3s_linear_infinite]',
        )}
        style={{
          boxShadow: `0 0 60px ${config.glowColor}, inset -20px -20px 60px rgba(0,0,0,0.5)`,
          transform: `scale(${orbScale})`,
        }}
      >
        <span className={cn('absolute inset-0 rounded-full bg-linear-to-br', config.orbGradient)} />
        {/* Specular highlights */}
        <span className="absolute left-10 top-6 h-16 w-24 -rotate-12 rounded-full bg-white/25 blur-xl" />
        <span className="absolute left-14 top-4 h-8 w-14 -rotate-12 rounded-full bg-white/15 blur-md" />
        <span
          className="absolute inset-0 rounded-full"
          style={{ boxShadow: 'inset -20px -20px 60px rgba(0,0,0,0.45)' }}
        />
      </span>
    </button>
  );
}

// ─── Waveform dots ────────────────────────────────────────────────────────────

export function WaveformDots({ active }: { active: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={cn(
            'rounded-full bg-white/30 transition-all duration-150',
            active
              ? 'h-2 w-1.5 animate-[typing-dot_1.2s_ease-in-out_infinite]'
              : 'h-1.5 w-1.5 opacity-20',
          )}
          style={active ? { animationDelay: `${i * 0.15}s` } : undefined}
        />
      ))}
    </div>
  );
}
