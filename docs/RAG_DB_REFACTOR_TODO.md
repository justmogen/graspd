# RAG DB Refactor Todo

Scope: Keep RAG + admin strong first, then expand to other domains.

## Done

- QA generator N+1 removed (prefetch existing QA chunk IDs once).
- Content relations extracted to `schema.relations.ts`.
- Admin uses `db.query` in selected relational paths.
- Admin document listing moved to cursor pagination.

## Not Done Yet (Priority)

- Remove random ordering strategy in QuickFire question selection.
  - Replace `ORDER BY RANDOM()` with one of:
    - precomputed random bucket column
    - hash-based deterministic sampling by session seed
    - two-step id sampling then fetch by id

- Add short TTL caching for low-churn reads.
  - Good candidates:
    - subject list
    - topic tree per grade+subject
    - workspace counts summaries
  - TTL suggestion:
    - 30 to 120 seconds
    - in-memory for single node, Redis for multi-node deployments

- Implement Redis-backed cache for production multi-node consistency.
  - Replace in-process cache for taxonomy reads with Redis keys:
    - `taxonomy:subjects`
    - `taxonomy:topics:{subjectId}:{grade}:{includeInactive}`
    - `taxonomy:subtopics:{topicId}`
    - `taxonomy:rag-topics:{grade}:{subjectId}:{includeInactive}`
  - Invalidate keys on admin writes:
    - `POST /admin/subjects`
    - `PATCH /admin/subjects/:id`
    - `POST /admin/topics`
    - `PATCH /admin/topics/:id`
  - Add cache observability:
    - hit/miss counters
    - Redis error fallback path to DB
    - timeout guard so cache outages do not block requests

- Introduce Drizzle relations gradually for other domains.
  - Then use `db.query` where nested relational reads reduce manual mapping.
  - Keep `db.select` for RAG retriever and advanced SQL-heavy queries.

- Add prepared statements for repeated hot-path reads.

- Add EXPLAIN ANALYZE checks for top heavy queries and track regressions.

## Later Domains To Convert Carefully

- session
- quickfire
- workspace
- lesson-plan

## Guardrail

- Migrate one domain at a time; keep API behavior stable while swapping query internals.
