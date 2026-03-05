/**
 * Graspd — light-mode design system.
 *
 * All tokens are set on :root. No .dark class needed.
 * color-scheme: light is set in index.html.
 *
 * This file exports palette constants for use in JS/TS
 * (e.g. chart libraries, canvas, dynamic styles).
 */

export const palette = {
  // Brand
  primary:       '#6467f2',
  primaryHover:  '#5053cc',
  primaryMuted:  'rgba(100, 103, 242, 0.12)',

  // Accents
  accentBlue:    '#38BDF8',
  accentCoral:   '#FF8787',
  accentGreen:   '#22C55E',

  // Surfaces
  bg:            '#f5f4ff',
  surface:       '#ffffff',
  raised:        '#f0eeff',
  sunken:        '#ede8ff',

  // Text
  text:          '#13122b',
  textMuted:     '#6e6d8f',
  textFaint:     '#9d9cb8',

  // Border
  border:        '#e2dff5',
  borderHover:   '#c8c4e8',

  // Status
  info:          '#38BDF8',
  success:       '#22C55E',
  warning:       '#F59E0B',
  error:         '#EF4444',
} as const

export type PaletteKey = keyof typeof palette

