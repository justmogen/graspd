---
name: security-rules
description: Security defaults for auth, secrets, input handling, and production readiness.
applyTo: '{backend,frontend}/**/*.{ts,tsx,js,jsx,sql}'
---

- Treat all user input as untrusted and validate at boundaries.
- Do not log secrets, tokens, or personal data.
- Enforce authorization checks on ownership-sensitive operations.
- Prefer allowlists over denylists for critical decisions.
- Keep failure modes explicit and safe.
