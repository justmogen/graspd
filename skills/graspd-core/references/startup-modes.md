# Startup Modes

## Local Developer Mode

- Run backend and frontend in separate terminals.
- Verify environment variables before boot.
- Run typecheck and lint before first functional test.

## Integration Verification Mode

- Start backend only with required external dependencies.
- Run integration tests for changed backend features.
- Verify auth and ownership paths.

## Pre-Release Smoke Mode

- Build both workspaces.
- Run targeted smoke checks on critical flows.
- Capture known issues and release decision notes.
