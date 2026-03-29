# Shadcn + Framer Motion Migration Plan

Status: Draft

## Purpose

This document captures the audit findings and an actionable migration plan to replace custom shared UI primitives with Shadcn UI components and move CSS keyframe/animation logic into Framer Motion for consistency and maintainability.

## Summary of recommended packages

- Run in `frontend/`:

```bash
pnpm dlx shadcn-ui@latest init
pnpm dlx shadcn-ui@latest add button input select dialog sheet popover tooltip
```

Optional useful additions:

```bash
npx shadcn-ui@latest add badge skeleton alert hover-card command
```

Notes: shadcn will add Radix and helper libs (CVA, tailwind-merge). `framer-motion` is already a dependency.

## High-level mapping (what to replace)

- Buttons
  - Replace `frontend/src/components/ui/button.tsx` with Shadcn `Button` variants.
  - Rewrite `frontend/src/components/ui/stateful-button.tsx` to use Shadcn `Button` while keeping the async state logic and Framer `AnimatePresence` for content swaps.

- Selects / Listbox
  - Replace `frontend/src/features/uploadDashboard/components/select.tsx` with Shadcn `Select`.
  - Replace `ContextSelect` (in `session-entrance-panel.tsx`) with Shadcn `Select` (maintain keyboard/accessibility behavior via Radix).

- Dialogs / Sheets
  - Replace `profile-slide-over.tsx` (panel) with Shadcn `Sheet` + motion for enter/exit.
  - Replace `delete-account-modal.tsx`, `delete-session-modal.tsx`, and `delete-conversation-modal.tsx` with Shadcn `Dialog` + motion.

- Dropdowns / Popovers
  - Any ad-hoc dropdowns and popovers should use Shadcn `Popover` or `HoverCard` where appropriate.

## Animation migration (CSS -> Framer Motion)

- Files containing keyframes to remove/replace:
  - `frontend/src/styles/keyframes.css` — contains `fade-in`, `slide-down`, `scale-in`, `rotate-border`, `sweep`, `drawer-enter`, etc.
  - `frontend/src/styles/components.css` — contains `.animated-border-btn`, `.animated-border-btn-primary` and their pseudo-elements.

- Replacement pattern examples (match timing & easing exactly):
  - `slide-down` 0.3s cubic-bezier(0.16, 1, 0.3, 1)
    - motion: `initial={{ opacity: 0, y: -8 }}` / `animate={{ opacity: 1, y: 0 }}` / `transition={{ duration: 0.3, ease: [0.16,1,0.3,1] }}`
  - `scale-in` 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)
    - motion: `initial={{ opacity: 0, scale: 0.8 }}` / `animate={{ opacity: 1, scale: 1 }}` / `transition={{ duration: 0.3, ease: [0.34,1.56,0.64,1] }}`
  - `rotate-border` 3s linear infinite
    - motion: `<motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 3, ease: 'linear' }} />`

## Files identified for edits (first pass)

- `/frontend/src/components/ui/button.tsx` — migrate to Shadcn `Button` and remove usage of `.animated-border-btn-primary` in favor of Tailwind + motion overlays.
- `/frontend/src/components/ui/stateful-button.tsx` — migrate visual bits; keep async flow and transitions.
- `/frontend/src/features/uploadDashboard/components/select.tsx` — replace native `<select>` with Shadcn `Select`.
- `/frontend/src/features/tutoring/components/session-entrance-panel.tsx` — replace `ContextSelect` custom listbox with Shadcn `Select`.
- `/frontend/src/features/profile/components/profile-slide-over.tsx` — migrate to `Sheet` + `motion`.
- `/frontend/src/features/profile/components/delete-account-modal.tsx` — migrate to `Dialog` + `motion`.
- `/frontend/src/features/tutoring/components/delete-session-modal.tsx` — migrate to `Dialog` + `motion`.
- `/frontend/src/features/tutoring/components/delete-conversation-modal.tsx` — migrate to `Dialog` + `motion`.
- `/frontend/src/styles/keyframes.css` — remove replaced keyframes after migration.
- `/frontend/src/styles/components.css` — strip animation-specific blocks (keep non-animated styles).

## Files safe to keep (no immediate replacement needed)

- `frontend/src/components/ui/empty-state.tsx` — simple primitive, keep (optionally wrap with Shadcn layout).
- `frontend/src/components/ui/glass-card.tsx` — design-specific shell, keep.
- `frontend/src/components/ui/intent-chip.tsx` — keep; can map to `Badge` if desired.
- `frontend/src/components/ui/skeleton.tsx` — optional to replace with Shadcn `Skeleton`.
- Complex domain blocks (mermaid, quiz blocks, markdown renderer) — keep as-is.

## Files to remove at the end (after full migration & verification)

- `/frontend/src/styles/keyframes.css` — remove after migrating all animations to Framer Motion and updating references.
- Animation sections in `/frontend/src/styles/components.css` (or remove file entirely if only used for animations) — remove or trim to non-animated rules.
- Replaced UI primitives (when fully migrated and imports updated):
  - `/frontend/src/components/ui/button.tsx` (if entirely replaced by Shadcn `Button` and wrappers)
  - `/frontend/src/components/ui/stateful-button.tsx` (if replaced)
  - `/frontend/src/features/uploadDashboard/components/select.tsx` (if replaced)

## Migration steps & priorities

1. Add Shadcn (init + selected components). Verify dev server builds.
2. Migrate `Button` + `StatefulButton` (high impact). Run UI smoke tests.
3. Migrate `Select` usages (upload dashboard + session entrance).
4. Migrate `Dialog`/`Sheet` modals to Shadcn and wrap with Framer `motion` for enter/exit (profile slide-over + delete flows).
5. Replace CSS keyframes with motion variants and remove `keyframes.css`.
6. Remove or trim `components.css` animation rules (animated-border classes).
7. Run `pnpm lint` and `pnpm build`; manual QA in app.

## Quick example commands

```bash
# from frontend/
pnpm dlx shadcn-ui@latest init
pnpm dlx shadcn-ui@latest add button select dialog sheet popover
pnpm install
pnpm dev
```

## Notes & caveats

- Do not delete files until all usages are updated across the codebase. Use CI/lint to catch missed references.
- Keep domain logic and hooks intact; migrate presentation only.
- Some CSS tokens used across many components must be preserved (colors, radii, shadows). Only remove animation-related rules once migrated.

## Appendix: quick reference of CSS animations -> Framer mapping

- `.animate-slide-down` -> `motion` with `y: -8 -> 0` and easing `[0.16,1,0.3,1]` (0.3s)
- `.animate-scale-in` -> `motion` with `scale: 0.8 -> 1` and easing `[0.34,1.56,0.64,1]` (0.3s)
- `rotate-border` -> continuous `rotate: 360` (duration 3s, linear, repeat Infinity)

---

If you'd like I can begin by migrating `Button` + `StatefulButton` now and open a PR with the changes and a simple QA checklist.
