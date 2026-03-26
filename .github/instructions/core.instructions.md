---
name: graspd-core-rules
description: Unified implementation, architecture, and security guardrails for backend and frontend.
applyTo: '{backend/src/**,backend/drizzle/**,frontend/src/**}'
---

Before implementation, read:

- [implementation playbook](../../docs/implementation/agent-system/IMPLEMENTATION_PLAYBOOK.md)

Core rules:

- Keep backend architecture split into platform capabilities, domain services, and API transport.
- Keep platform capabilities out of feature folders.
- Keep domain services independent from transport and provider wiring.
- Use Drizzle ORM and forward-only migrations.
- Keep server state in TanStack Query and UI state in Zustand.
- Use design tokens, avoid hardcoded style values.
- Validate untrusted input, enforce resource authorization, and avoid secret leakage.
- Prefer small, composable modules and explicit error handling.
