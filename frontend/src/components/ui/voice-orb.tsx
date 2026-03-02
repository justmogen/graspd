/* ────────────────────────────────────────────────────────────────────────── */
/*  VoiceOrb                                                                 */
/*  Animated pulsing circle for the voice tutor interface.                   */
/*  States: idle (slow breathing), listening (expanding rings),              */
/*          speaking (faster pulse with glow).                               */
/* ────────────────────────────────────────────────────────────────────────── */

export type VoiceOrbState = 'idle' | 'listening' | 'speaking';

interface VoiceOrbProps {
  state?: VoiceOrbState;
  /** Size in px. Defaults to 160. */
  size?: number;
  className?: string;
  onClick?: () => void;
}

const stateConfig: Record<VoiceOrbState, { color: string; ringColor: string; icon: string }> = {
  idle:      { color: 'bg-voice-idle',      ringColor: 'border-voice-idle/20',    icon: 'mic' },
  listening: { color: 'bg-voice-listening',  ringColor: 'border-voice-listening/30', icon: 'mic' },
  speaking:  { color: 'bg-voice-active',     ringColor: 'border-voice-active/20',  icon: 'volume_up' },
};

const pulseAnimation: Record<VoiceOrbState, string> = {
  idle:      'animate-[voice-pulse_3s_ease-in-out_infinite]',
  listening: 'animate-[voice-pulse_1.4s_ease-in-out_infinite]',
  speaking:  'animate-[voice-pulse_0.8s_ease-in-out_infinite]',
};

export default function VoiceOrb({
  state = 'idle',
  size = 160,
  className = '',
  onClick,
}: VoiceOrbProps) {
  const { color, ringColor, icon } = stateConfig[state];
  const innerSize = size * 0.5;

  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'relative inline-flex items-center justify-center rounded-full transition-all duration-slow',
        className,
      ].join(' ')}
      style={{ width: size, height: size }}
      aria-label={state === 'listening' ? 'Listening… tap to stop' : 'Tap to speak'}
    >
      {/* Outer ring 1 */}
      <span
        className={[
          'absolute inset-0 rounded-full border-2 opacity-40',
          ringColor,
          pulseAnimation[state],
        ].join(' ')}
      />

      {/* Outer ring 2 (offset animation) */}
      <span
        className={[
          'absolute inset-2 rounded-full border-2 opacity-25',
          ringColor,
          pulseAnimation[state],
        ].join(' ')}
        style={{ animationDelay: '0.3s' }}
      />

      {/* Core orb */}
      <span
        className={[
          'flex items-center justify-center rounded-full text-white shadow-glow transition-colors duration-normal',
          color,
          pulseAnimation[state],
        ].join(' ')}
        style={{ width: innerSize, height: innerSize }}
      >
        <span className="material-symbols-outlined text-3xl">{icon}</span>
      </span>
    </button>
  );
}
