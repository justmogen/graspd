## Summary

This document inventories frontend custom UI primitives and CSS animations, maps which can be replaced by Shadcn (Radix + Tailwind) components, lists files that need edits, and gives exact Framer Motion replacements (timings/eases) to match existing CSS keyframes.

1. Shadcn components to install

---

Run the shadcn installer to add the primitives you will replace. Example commands (one-by-one is fine):

- npx shadcn-ui@latest add button
- npx shadcn-ui@latest add input
- npx shadcn-ui@latest add select
- npx shadcn-ui@latest add dialog
- npx shadcn-ui@latest add popover
- npx shadcn-ui@latest add dropdown-menu
- npx shadcn-ui@latest add card
- npx shadcn-ui@latest add skeleton
- npx shadcn-ui@latest add avatar
- npx shadcn-ui@latest add sheet # slide-over
- npx shadcn-ui@latest add tooltip
- npx shadcn-ui@latest add checkbox
- npx shadcn-ui@latest add switch
- npx shadcn-ui@latest add toast

Notes:

- Framer Motion is already installed in this repo. No action needed for it.
- The shadcn CLI installs Radix + component wrappers; you may still want to keep some small wrappers for design-system Tailwind classes.

2. Files/components that are good candidates for full replacement

---

High-confidence replacements (use shadcn primitives + Tailwind wrappers):

- `frontend/src/components/ui/button.tsx` -> replace with `shadcn` Button + variant classes
- `frontend/src/components/ui/stateful-button.tsx` -> replace inner UI with `shadcn` Button; keep Framer Motion usage for the content transitions, or re-implement with `motion` wrappers around `Button`.
- `frontend/src/components/ui/skeleton.tsx` -> replace with `shadcn` Skeleton
- Any places currently using `animated-border-btn*` styles (primary/ghost) — wrap `shadcn` Button with an animated border wrapper (motion) and Tailwind variant classes.

Component-level replacements (partial / wrapper):

- `GlassCard` -> `shadcn Card` (keep glass visual as wrapper classes)
- `MobileNavOrb` -> could use `shadcn` Popover or Sheet for the menu content; keep custom orb button styles but replace popup markup with `Popover` for accessibility
- `NavBar` profile button that opens `ProfileSlideOver` -> replace the slide-over implementation with `shadcn` Sheet
- `Select` usages (project has a local `Select` component at `frontend/src/components/ui/select.tsx`) -> replace with `shadcn` Select in forms and drop-in wrappers

3. Files that need changes (non-exhaustive, prioritized)

---

Primary files to edit (high value / frequent use):

- frontend/src/components/ui/button.tsx
- frontend/src/components/ui/stateful-button.tsx
- frontend/src/components/ui/skeleton.tsx
- frontend/src/components/ui/glass-card.tsx
- frontend/src/components/ui/intent-chip.tsx (if design-alike exists in shadcn chips/tags)
- frontend/src/components/ui/select.tsx (replace with shadcn Select)
- frontend/src/components/shared/nav-bar.tsx (Profile slide-over -> shadcn Sheet)
- frontend/src/components/shared/mobile-nav-orb.tsx (menu -> Popover/Sheet)

Animation & keyframes (must be ported to Framer Motion):

- frontend/src/styles/keyframes.css (remove or keep as fallback; preferred: remove the keyframes that we migrate)
- frontend/src/features/tutoring/components/chat-message.tsx (typing-dot spans)
- frontend/src/features/tutoring/components/chat-panel.tsx (message-cadence-enter wrappers)
- frontend/src/features/tutoring/components/session-history-panel.tsx (history-item reveal)
- frontend/src/features/tutoring/components/conversation-history-panel.tsx (history-item reveal)
- frontend/src/features/tutoring/components/voice-ambient/voice-ambient-ui.tsx (ThinkingBar sweep)
- Any files that add class: `animated-border-btn` or `animated-border-btn-primary` (widespread — see component/library usages across features)

Where `animated-border-btn*` is used widely: search results show many feature pages/flows using these classes (quickfire, onboarding, profile, settings, etc.). Instead of editing every page, create a single `ui/button` wrapper (shadcn Button + Motion border) and replace class usage imports to use the new wrapper.

4. CSS keyframes & how to port to Framer Motion (exact matches)

---

Important CSS keyframes found in `frontend/src/styles/keyframes.css`:

- typing-dot
  - CSS: duration 1.4s, ease-in-out, infinite; keyframe stops: 0%/60%/100% opacity 0.3,y 0; 30% opacity 1,y -4px
  - Framer Motion implementation (per-dot with delay):
    - animate: { y: [0, -4, 0, 0], opacity: [0.3, 1, 0.3, 0.3] }
    - transition: { duration: 1.4, times: [0, 0.3, 0.6, 1], repeat: Infinity, ease: 'easeInOut', delay: DOT_DELAY }

- rotate-border
  - CSS: to { --border-angle: 360deg } using @property; animation-duration: 3s linear infinite
  - Framer Motion replacement: wrap the gradient/border element with motion.div and animate rotation explicitly:
    - animate: { rotate: 360 }
    - transition: { repeat: Infinity, duration: 3, ease: 'linear' }
  - Implementation detail: replace `::before` conic mask with an absolutely-positioned `motion.div` that has the conic-gradient background and `pointer-events: none`.

- sweep
  - CSS: 0% transform: translateX(-100%); 100% translateX(500%); duration: 1.2s linear infinite
  - Framer Motion: motion.div animate: { x: ['-100%', '500%'] } transition: { repeat: Infinity, duration: 1.2, ease: 'linear' }

- drawer-enter
  - CSS: from { opacity:0; transform: translateX(-18px) scale(0.985)} to {opacity:1 transform:none}; duration: 360ms cubic-bezier(0.16,1,0.3,1)
  - Framer Motion: initial={{opacity:0, x:-18, scale:0.985}} animate={{opacity:1, x:0, scale:1}} transition={{duration:0.36, ease:[0.16,1,0.3,1]}}

- history-item-reveal
  - CSS: from translateX(-10px) to 0; duration 320ms, ease same as above
  - Framer Motion: initial={{opacity:0, x:-10}} animate={{opacity:1, x:0}} transition={{duration:0.32, ease:[0.16,1,0.3,1]}}

- message-cadence-enter
  - CSS: translateY(10px) -> 0; duration 420ms, ease same as above
  - Framer Motion: initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} transition={{duration:0.42, ease:[0.16,1,0.3,1]}}
  - Per-item stagger: existing implementation uses inline style animationDelay: `${Math.min(idx * 18, 110)}ms`. With Framer Motion you can either:
    - Use a manual per-item delay: transition={{ delay: Math.min(idx * 0.018, 0.11) }} OR
    - Wrap the list in <AnimatePresence> and use staggerChildren in `variants` with `staggerChildren: 0.018`.

Exact timing / easing constants summary:

- typing-dot: duration 1.4s, ease: ease-in-out
- rotate-border: duration 3s, linear
- sweep: duration 1.2s, linear
- drawer-enter: duration 0.36s, ease: cubic-bezier(.16,1,.3,1)
- history-item-reveal: duration 0.32s, same ease
- message-cadence-enter: duration 0.42s, same ease

5. Implementation recommendations

---

A. Centralize the button variant

- Create a `ui/shadcn-button.tsx` wrapper that composes the `shadcn` Button and applies design-system Tailwind classes.
- Implement the conic-gradient border ring as a small absolutely-positioned `motion.div` inside the button wrapper. That ensures the animation is only defined once.
- Replace all class-based uses of `animated-border-btn*` by importing this wrapper instead of relying on global CSS classes.

B. Migrate list and drawer animations to Framer Motion

- Replace `className="message-cadence-enter"` wrappers with `<motion.div initial=... animate=... transition=...>` using the exact durations/easings above.
- For lists, use per-index delay or `staggerChildren` to preserve stagger timing; convert ms -> seconds (18ms => 0.018s).

C. Typing dots

- Replace inline spans using `style.animation` for `typing-dot` with three `motion.span` instances. Use identical timing via `times` array so each dot matches the 0/30%/60/100% keyframe behavior; stagger by 0ms/200ms/400ms (CSS used 0,200,400ms).

D. Sweep bar

- Replace the span with `motion.span` animating `x` from `-100%` to `500%` with duration 1.2s linear infinite.

E. Remove migrated keyframes

- After migrating each usage, remove the corresponding `@keyframes` and `.animate-*` helper classes from `frontend/src/styles/keyframes.css`. Keep any non-migrated helpers for fallback only.

6. What should remain as-is

---

- Complex custom visuals that are not one-to-one with shadcn primitives and that implement brand-specific glassmorphism or gradients can remain as small wrappers (e.g., `GlassCard`) but be refactored to use `shadcn` Card for semantics/accessibility where helpful.
- `StatefulButton` already uses Framer Motion for internal content transitions — keep this pattern, just switch the underlying button to `shadcn Button`.
- MarkdownRenderer, Mermaid/quiz blocks, and other content renderers should remain; they are not UI primitives to replace.
- Any component that requires bespoke layout or heavy CSS (e.g., cytoscape integration) should be left intact.

7. Migration checklist (suggested order)

---

1. Add shadcn components you will use (button, dialog, select, sheet, popover, card, skeleton).
2. Create a `ui/` bridge layer: `ShadcnButton.tsx` + `ShadcnButtonAnimatedBorder.tsx` (motion wrapper). Replace all `animated-border-btn*` uses by this wrapper.
3. Replace `ui/button.tsx` implementation with the wrapper and export same API.
4. Replace `ui/select.tsx` with shadcn `Select` (create a thin wrapper to preserve API).
5. Replace `ui/skeleton.tsx` with shadcn Skeleton.
6. Migrate list/drawer animations in `chat-panel.tsx`, `chat-message.tsx`, `session-history-panel.tsx` to Framer Motion variants (use AnimatePresence where appropriate).
7. Remove migrated keyframes from `src/styles/keyframes.css` and remove uses of `animate-*` classes.
8. Run the app and visually validate transitions; adjust easing/values if tiny visual differences appear.

8) Quick code snippets (copyable)

---

Typing dot (dotDelay in seconds):

<motion.span
aria-hidden
animate={{ y: [0, -4, 0, 0], opacity: [0.3, 1, 0.3, 0.3] }}
transition={{ duration: 1.4, times: [0, 0.3, 0.6, 1], ease: 'easeInOut', repeat: Infinity, delay: dotDelay }}
/>

Message entry (message-cadence-enter replacement):

<motion.div
initial={{ opacity: 0, y: 10 }}
animate={{ opacity: 1, y: 0 }}
transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1], delay: idx * 0.018 }}

> ...message
> </motion.div>

Rotate border (button wrapper):

<motion.div
aria-hidden
className="absolute inset-[-2px] rounded-[inherit] pointer-events-none"
style={{ background: 'conic-gradient(from 0deg, ...)' }}
animate={{ rotate: 360 }}
transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}
/>

Sweep bar:

<motion.span
className="absolute inset-y-0 left-0 w-1/4 rounded-full bg-primary/50"
initial={{ x: '-100%' }}
animate={{ x: '500%' }}
transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
/>

9. Next steps I can take for you (pick one)

---

- I can scaffold the `ShadcnButtonAnimatedBorder` wrapper and update `ui/button.tsx` to use it (small PR).
- I can implement the typing-dot Framer Motion replacement in `chat-message.tsx` and remove CSS usage there.
- I can produce a batch of `grep` results listing all files that reference `animated-border-btn` so we can replace them systematically.

---

File: frontend/SHADCN_FRAMER_MIGRATION_ANALYSIS.md
Created by: migration analysis script
