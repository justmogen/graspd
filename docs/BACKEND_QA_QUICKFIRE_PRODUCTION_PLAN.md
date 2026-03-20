# Backend Plan: RAG QA Generation to Production Quickfire Routes

Date: 2026-03-19
Scope: backend only (RAG ingestion, QA generation, Quickfire delivery, routes, reliability)

## 1) Current QA Output From Your RAG (Code-Verified)

Today your QA generator is configured to produce exactly 3 QA pairs per eligible chunk.

Source:

- backend/src/features/rag/qaGenerator.ts
  - QA_PER_CHUNK = 3
  - skip if tokenCount < 30
  - skip if chunk already has QA and skipExisting=true

So your current per-document expected output is:

generated_qa_count = 3 \* eligible_chunks_successfully_generated

Where eligible chunk means:

- tokenCount >= 30
- no existing QA row for that chunk (when skipExisting=true)
- model generation did not fail for that chunk

Important behavior in current pipeline:

- QA generation errors are non-fatal at ingestion stage
- document can still move to done even with 0 generated QA

Source:

- backend/src/features/rag/ingestDocument.ts

## 2) Recommendation: How Many QA Items To Generate

For production quickfire, do not treat QA_PER_CHUNK as one fixed number globally.
Use adaptive generation with caps and quality gates:

1. curriculum_design chunks:

- 2 stems/chunk, high quality, concept-focused

2. notes chunks:

- 3 stems/chunk (your current baseline is reasonable here)

3. knec_exam + knec_scoring_guide chunks:

- 4 stems/chunk with stronger distractor quality and rubric alignment

4. scheme_of_work + lesson_plan:

- 1-2 stems/chunk, lower priority

Practical target pool for reliable quickfire by subject/topic/grade:

- minimum active bank before enabling quickfire in that topic: 120 MCQs
- healthy production target: 300-600 MCQs/topic for low repetition across months

## 3) Decision: Bank-First vs Live-From-RAG

Use bank-first as default. Keep live generation as fallback only.

Why:

- lower latency and lower token spend at quiz runtime
- deterministic quality and stronger anti-repetition behavior
- easier observability, retries, and SLOs

Runtime live generation should be used only when:

- bank retrieval returns insufficient candidates
- and fallback budget/rate limits allow it

## 4) Backend Architecture (Target)

## 4.1 Domain Separation

A) Ingestion domain (offline)

- parse/chunk/embed
- generate QA candidates
- validate + deduplicate + score
- persist QA bank

B) Quiz runtime domain (online)

- create quiz session by subject/topic/grade/difficulty
- retrieve banked MCQs with diversity constraints
- submit answers deterministically
- generate explanation with cache/fallback

## 4.2 Data Additions (new tables)

1. qa_generation_jobs

- id, document_id, status, started_at, finished_at
- chunks_total, chunks_eligible, chunks_failed, qa_inserted
- fail_reasons jsonb

2. qa_items

- id, chunk_id, grade, subject, strand, sub_strand
- topic_id/topic_label
- question_stem
- options jsonb (A,B,C,D)
- correct_option
- explanation_seed
- blooms_level
- difficulty_band
- quality_score
- semantic_hash
- question_embedding (vector)
- is_active
- created_at, updated_at

3. qa_item_exposure

- id, user_id, qa_item_id, session_id
- topic_id
- served_at, answered_at, is_correct

4. qa_session_state (if separate from current quickfire_sessions)

- id, user_id, grade, subject, topic_id, difficulty
- status, started_at, completed_at

## 5) Route Plan (Backend)

Keep current quickfire routes until migration completes, then converge under one QA namespace.

## 5.1 New Recommended Routes

1. POST /api/qa/sessions

- creates session using grade from profile + subject/topic from request
- returns first question set

2. GET /api/qa/sessions/:id

- session state and unanswered/answered progression

3. POST /api/qa/questions/:id/submit

- deterministic answer check
- explanation fetch/generation
- idempotent submit guard

4. POST /api/qa/sessions/:id/next

- returns next question with diversity + anti-repeat filters

5. GET /api/qa/history

- filters by subject/topic/date

6. POST /api/admin/qa/generate/:documentId

- force/regenerate QA for a specific document

7. GET /api/admin/qa/jobs/:jobId

- QA generation job status and failure reasons

## 5.2 Existing Route Fixes Needed Immediately

1. quickfire session subject hardcode bug

- backend/src/features/quickfire/quickfire.helpers.ts

2. quickfire topic not represented at create-session boundary

- backend/src/features/quickfire/quickfire.schema.ts

3. question count guarantee

- backend/src/features/quickfire/question-generator.ts

## 6) Generation Quality Gates (Must-Have)

For each candidate MCQ before insert:

1. Schema validation

- exactly 4 options
- option IDs A-D only
- unique option text after normalization
- correct option present in options

2. Grounding validation

- question answerable from chunk context
- reject if unsupported claim risk is high

3. Ambiguity validation

- reject if more than one option semantically correct

4. Copyright-safe rewriting

- reject if high n-gram overlap with source chunk over threshold

5. Diversity validation

- avoid near-duplicate stems in same chunk batch

## 7) Anti-Duplicate and Anti-Repetition Strategy

Use three layers together:

1. lexical dedup

- normalized stem hash + unique index guard

2. semantic dedup

- embedding similarity threshold against existing qa_items in same grade+subject+topic

3. per-user exposure filter at serve time

- exclude seen items for cooldown window (for example 30 days)

Plus session diversity constraints:

- max one question per sub_strand in a moving window
- blooms distribution per session (not all same level)

## 8) Token Cost Strategy

## 8.1 Spend tokens offline

Move most generation to ingestion jobs and background regeneration.

## 8.2 Runtime token minimization

1. answer correctness is deterministic (no LLM call needed)
2. explanation generation only when needed
3. explanation cached by key:

- qa_item_id + selected_option + grade_band + locale

## 8.3 Batch model calls

- batch candidate generation per chunk group
- batch embeddings for stems

## 8.4 Dynamic fallback budget

- per-minute token budget for live fallback
- fail gracefully with lower-latency deterministic responses when budget exhausted

## 9) Caching Plan

1. Candidate pool cache

- key: grade|subject|topic|difficulty
- value: ranked qa_item ids
- TTL: short (5-15 minutes)

2. User exclusion cache

- key: user|topic|recent_window
- value: recently served ids
- TTL: session + short tail

3. Explanation cache

- persistent table + optional redis layer

4. Admin QA metrics cache

- summary counters per document and per topic

## 10) Reliability and Observability

## 10.1 Metrics

1. qa_generation_chunks_total
2. qa_generation_chunks_failed
3. qa_generation_items_inserted
4. qa_generation_duration_ms
5. quickfire_pool_hit_rate
6. quickfire_fallback_rate
7. answer_submit_idempotency_conflicts
8. explanation_cache_hit_rate

## 10.2 Logging

Structured logs with fields:

- document_id, chunk_id, subject, grade, topic, failure_code, model, latency_ms

## 10.3 SLO targets

1. quiz first-question p95 < 700 ms (bank hit)
2. submit-answer p95 < 400 ms deterministic path
3. generation job success > 98% per document

## 11) Migration Plan (Phased)

## Phase 0: Correctness hotfixes (1 sprint)

1. fix subject hardcode
2. add topic fields to quickfire session create schema and persistence
3. enforce answer option enum and idempotent submit check
4. guarantee returned questionCount via backfill strategy
5. add QA generation counters to ingestion result + admin endpoint

## Phase 1: QA bank hardening (1-2 sprints)

1. create qa_generation_jobs and qa_items
2. move MCQ generation from ad-hoc conversion to validated pipeline
3. implement lexical + semantic dedup
4. add per-topic minimum pool policy

## Phase 2: Runtime route convergence (1 sprint)

1. introduce /api/qa routes
2. keep /api/quickfire compatibility adapter
3. start serving from qa_items bank

## Phase 3: Cost/performance optimization (ongoing)

1. explanation caching and templates
2. fallback budget controls
3. retrieval and diversity tuning based on telemetry

## 12) File-by-File Backend Work Plan

## 12.1 RAG/ingestion

1. backend/src/features/rag/qaGenerator.ts

- adaptive per content_type generation counts
- emit generation diagnostics per chunk
- optional strict mode to fail job when 0 generated

2. backend/src/features/rag/ingestDocument.ts

- persist qa generation stats
- add explicit qa_failed or qa_partial state

3. backend/src/features/admin/admin.service.ts

- expose QA stats and retry QA-only path

## 12.2 Quickfire domain

1. backend/src/features/quickfire/quickfire.schema.ts

- add subject/topic input fields (subject can still be verified server-side)

2. backend/src/features/quickfire/quickfire.helpers.ts

- remove mathematics hardcode

3. backend/src/features/quickfire/question-generator.ts

- ensure guaranteed count
- add per-user anti-repeat filters
- fix sourceChunk attribution

4. backend/src/features/quickfire/session.operations.ts

- enforce idempotent submit atomically

## 12.3 New QA domain (recommended)

1. backend/src/features/qa/qa.routes.ts
2. backend/src/features/qa/qa.controller.ts
3. backend/src/features/qa/qa.service.ts
4. backend/src/features/qa/qa.schema.ts

This preserves your common 4-file feature pattern while giving QA a first-class backend boundary.

## 13) Test Plan (Backend)

Integration tests to add before rollout:

1. ingestion with QA enabled produces rows > 0 for known fixture
2. ingestion with model failure records qa_failed correctly
3. create QA session enforces grade from profile and topic from request
4. repeated session for same topic avoids recently seen questions
5. submit answer twice returns conflict on second submit
6. fallback generation path used only when pool is exhausted
7. route auth and ownership checks for all session/question endpoints

## 14) Final Guidance

You should continue generating QA in pipeline and use it as the primary source for quickfire.
Do not rely on live RAG question generation as your default production path.

Best production shape:

- offline QA bank generation + quality gates + dedup
- online fast retrieval + deterministic answer evaluation
- controlled LLM usage only for explanations and rare fallbacks

That combination gives you the strongest reliability, latency, and cost profile for a quiz product at scale.
