# Security Reference

## Scope

Use this reference for authentication, authorization, secrets handling, uploads, and external API or model integrations.

## Core Rules

- Authenticate early and authorize per resource ownership.
- Validate and sanitize untrusted input at API boundaries.
- Do not log secrets, tokens, or sensitive profile data.
- Use explicit allowlists for capability selection where possible.
- Fail closed on ambiguous auth decisions.

## Production Checks

- Access control checks are present in route and service layers.
- Error messages avoid leaking sensitive internals.
- Sensitive config only comes from environment or secret manager.
- Uploaded content handling includes size and type guards.
