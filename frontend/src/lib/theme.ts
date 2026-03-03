/**
 * Graspd — dark-only design system.
 *
 * All tokens are set on :root. No .dark class needed.
 * color-scheme: dark is set in index.html.
 *
 * This file exports palette constants for use in JS/TS
 * (e.g. chart libraries, canvas, dynamic styles).
 */

export const palette = {
  // Brand
  primary:       '#6467f2',
  primaryHover:  '#5053cc',
  primaryMuted:  'rgba(100, 103, 242, 0.15)',

  // Accents
  accentBlue:    '#38BDF8',
  accentCoral:   '#FF8787',
  accentGreen:   '#22C55E',

  // Surfaces
  bg:            '#101122',
  surface:       '#1b1c2e',
  raised:        '#232438',
  sunken:        '#0c0d1a',

  // Text
  text:          '#ffffff',
  textMuted:     '#9d9db9',
  textFaint:     '#6b6b7f',

  // Border
  border:        '#282839',
  borderHover:   '#363850',

  // Status
  info:          '#38BDF8',
  success:       '#22C55E',
  warning:       '#F59E0B',
  error:         '#EF4444',
} as const

export type PaletteKey = keyof typeof palette

