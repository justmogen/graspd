/* ────────────────────────────────────────────────────────────────────────── */
/*  UI Primitives – Barrel Export                                            */
/*  Import from '@/components/ui' for clean, one-line imports.               */
/* ────────────────────────────────────────────────────────────────────────── */

/* ── Core ──────────────────────────────────────────────────────── */
export { default as Avatar } from './avatar';
export type { AvatarSize, AvatarStatus } from './avatar';

export { default as Badge } from './badge';
export type { BadgeVariant, BadgeSize } from './badge';

export { default as Button } from './button';
export type { ButtonVariant } from './button';

export { default as Card } from './card';
export type { CardVariant } from './card';

export { default as Checkbox } from './checkbox';

export { default as Divider } from './divider';

export { default as Icon } from './icon';

export { TextInput, PasswordInput } from './input';
export type { TextInputProps, PasswordInputProps } from './input';

/* ── Feedback & overlay ────────────────────────────────────────── */
export { default as Modal } from './modal';
export { default as Drawer } from './drawer';

export { default as Tooltip } from './tooltip';

export { default as Skeleton } from './skeleton';
export type { SkeletonVariant } from './skeleton';

export { toast, ToastContainer } from './toast';
export type { ToastVariant } from './toast';

export { default as EmptyState } from './empty-state';

/* ── Data display ──────────────────────────────────────────────── */
export { default as ProgressBar } from './progress-bar';
export type { ProgressBarSize, ProgressBarColor } from './progress-bar';

export { default as ProgressRing } from './progress-ring';
export type { ProgressRingSize } from './progress-ring';

export { default as Tabs } from './tabs';
export type { TabItem } from './tabs';

/* ── Domain-specific ───────────────────────────────────────────── */
export { default as ChatBubble, TypingIndicator } from './chat-bubble';
export type { ChatBubbleVariant } from './chat-bubble';

export { default as VoiceOrb } from './voice-orb';
export type { VoiceOrbState } from './voice-orb';

export { default as RoadmapNode, RoadmapConnector } from './roadmap-node';
export type { RoadmapNodeStatus } from './roadmap-node';

export { default as GoogleIcon } from './google-icon';
