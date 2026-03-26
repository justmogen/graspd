# Database Reference

## Scope

Use this reference for schema updates, migration design, query safety, and ownership constraints.

## Core Rules

- Use Drizzle for all schema and query paths.
- Write forward-only migrations and do not rewrite historical migrations in normal flow.
- Add constraints and indexes aligned with access patterns.
- Keep data model naming stable and explicit.
- Validate tenant or ownership boundaries in service logic.

## Production Checks

- Migration is reversible operationally through a follow-up migration if needed.
- New indexes do not conflict with write-heavy paths.
- Query filters match available indexes.
- Response contracts stay backward-compatible unless a versioned break is intentional.
