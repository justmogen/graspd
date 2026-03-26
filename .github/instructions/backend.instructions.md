---
name: backend-rules
description: Backend implementation rules for Express, Drizzle, and service boundaries.
applyTo: backend/src/**/*.ts
---

- Keep HTTP concerns in controllers and business logic in services.
- Use typed request and response contracts.
- Use `AppError` for expected error paths.
- Use Drizzle ORM for data access.
- Keep domain-level logic independent from transport details.
- Add or update integration tests for behavior changes in critical routes.
