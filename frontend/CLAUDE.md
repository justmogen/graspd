Use the existing design system and Tailwind for everything. Reference `src/shared/design-system-showcase.tsx` for all available tokens.
Maintain the same design patterns and architecture.
Instead of generating boilerplate for concepts easily handled by shadcn, framer-motion, or other existing UI libraries, recommend them for specific things instead.

## File Length Rule

No component file should exceed **200 lines**. Split large components into sub-components in sibling files.
Exception: `src/shared/design-system-showcase.tsx` — kept long intentionally to document the full design system in one place.

## Design Token Rules (NEVER use raw Tailwind palette classes)

| Purpose             | Class to use      | Never use                    |
| ------------------- | ----------------- | ---------------------------- |
| Error / destructive | `text-error`      | `text-red-*`                 |
| Success             | `text-success`    | `text-green-*`               |
| Warning             | `text-warning`    | `text-yellow-*`              |
| Info / accent blue  | `text-info`       | `text-sky-*` / `text-blue-*` |
| Primary brand       | `text-primary`    | `text-indigo-*`              |
| Muted text          | `text-muted`      | `text-gray-*`                |
| Faint / placeholder | `text-faint`      | `text-slate-*`               |
| Page background     | `bg-background`   | `bg-purple-50`               |
| Card surface        | `bg-surface`      | `bg-white`                   |
| Raised panel        | `bg-raised`       | hardcoded hex                |
| Border              | `border-border`   | `border-gray-*`              |
| Focus ring          | `ring-primary/10` | custom ring colors           |

The same rule applies to `bg-*`, `border-*`, `ring-*`, `fill-*`, `stroke-*` prefixes.
Never hardcode hex values in className strings; use CSS custom property tokens.

## Component Patterns

- Error messages below form fields: `<p className="mt-2 text-center text-xs text-error">`
- Success confirmations: `<p className="text-xs text-success">`
- Loading/muted hints: `<p className="text-xs text-faint">`

## AI Context References

Before writing any code for state management, styling, or AI streaming, you MUST read the respective documentation files located in the `../../.context/` directory to ensure you are using the latest syntax suitable for our 2026 stack.
