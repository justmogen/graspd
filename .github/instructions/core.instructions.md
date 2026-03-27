---
name: stack-core-rules
description: Reusable architecture, quality, and OWASP-aligned security guardrails for backend and frontend.
applyTo: '{backend/src/**,backend/drizzle/**,frontend/src/**}'
---

**AI SWE Core Principles (Enterprise Constraints):**

- **Zero Hallucination:** Do NOT invent NPM packages, internal methods, or Drizzle ORM syntax. If unsure of an API, use the `read_file` or `grep_search` tool to verify the local implementation first.
- **Surgical Edits Only:** Do not rewrite entire files to make a minor change. Preserve existing comments, formatting, and structural paradigms.
- **Test-Driven:** All new domain logic must be accompanied by relevant unit/integration tests. Do not leave "TODO" blocks for the user to finish the testing.
- **Fail Fast:** If asked to do something that breaks security or architecture constraints, stop immediately and explain the violation.

Core rules:

- Keep architecture layered: platform capabilities, domain services, and API transport.
- Keep platform capabilities out of feature folders.
- Keep domain services independent from transport and provider wiring.
- Use strict TypeScript, explicit contracts, and typed error handling.
- Use Drizzle ORM and forward-only migrations.
- Keep server state in TanStack Query and UI state in Zustand.
- Use design tokens and avoid hardcoded style values.
- Prefer small, composable modules and explicit error handling.

Security rules (OWASP web and API aligned):

- Enforce authentication and per-resource authorization on all protected endpoints.
- Validate all untrusted input with schema and allowlist checks at boundaries.
- Use parameterized queries and avoid dynamic query construction with untrusted input.
- Minimize data exposure using explicit response contracts and field allowlists.
- Apply resource controls: request size limits, rate limits, pagination, and timeouts.
- Fail closed on auth or policy ambiguity and return safe error messages.
- Treat third-party API and model outputs as untrusted until validated.
- Do not log secrets, access tokens, or sensitive personal data.

Tool-specific deep references (repository-local):

- `skills/graspd-core/references/react-practices.md`
- `skills/graspd-core/references/zustand-practices.md`
- `skills/graspd-core/references/tanstack-query-practices.md`
- `skills/graspd-core/references/drizzle-practices.md`

Stack scoping note:

- Do not apply Next.js-specific guidance in this repository unless explicitly requested for external projects.
