---
name: frontend-rules
description: Frontend React, TanStack Router, and state management guardrails.
applyTo: frontend/src/**/*.{ts,tsx,css}
---

- Use feature folders with small components and extracted hooks.
- Keep server state in TanStack Query and UI state in Zustand.
- Keep route-aware data loading aligned with TanStack Router patterns.
- Use design tokens and avoid hardcoded hex values in class names.
- Prefer accessibility-safe patterns for interactive components.
