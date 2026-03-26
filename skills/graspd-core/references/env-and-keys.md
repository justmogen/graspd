# Environment and Keys

## Baseline

- Keep secrets in environment management, never in source files.
- Validate required keys before runtime operations.
- Maintain separate values for local, staging, and production.

## Operational Rules

- Never echo full key values to logs.
- Use suffix or masked display when verification is needed.
- Document key purpose and owner in secure team docs.

## Rotation Trigger Examples

- Suspected key leak.
- Team member role change.
- Scheduled security rotation window.
