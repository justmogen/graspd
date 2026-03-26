---
name: database-rules
description: Database schema and migration safety rules.
applyTo: backend/{src/db/**,drizzle/**}
---

- Use forward-only migrations.
- Never edit old applied migration files unless explicitly required and coordinated.
- Keep schema changes backward-compatible when possible.
- Index columns used by frequent filters and joins.
- Validate ownership and tenant boundaries in query paths.
