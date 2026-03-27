# RAG + QA Production Analysis (Backend-First)

Date: 2026-03-19
Scope: backend RAG ingestion, QA generation, quickfire integration, frontend session flow integration

## 1. Executive Summary

The current pipeline already includes parse -> chunk -> embed -> QA generation, but QA records can remain at zero without making the document fail. This is because QA generation errors are treated as non-fatal and the pipeline is still marked done.

Quickfire is partially implemented in backend but is not wired in frontend (frontend quickfire page is still placeholder), and it currently does not honor per-topic generation and has a critical subject hardcode bug to mathematics.

If this ships to production without redesign, likely outcomes are:

- inconsistent QA coverage across uploaded documents
- repeated or low-diversity questions
- subject/topic mismatch for students
- weak observability when QA generation silently fails

Recommendation: keep current RAG retrieval for tutoring, but introduce a dedicated QA domain service with strict quality gates, deterministic deduplication, explicit QA job states, and a session-attempt model that tracks history by subject + topic.

## 2. What Exists Today (Code-Verified)

### 2.1 RAG Ingestion Flow

Current ingestion path:

1. Admin upload inserts curriculum_documents row
2. chunkPdf creates text chunks with token counts
3. embedAndStoreChunks writes curriculum_chunks vectors
4. generateQaPairsForDocument attempts synthetic QA inserts

Relevant files:

- backend/src/features/rag/ingestDocument.ts
- backend/src/features/rag/embedder.ts
- backend/src/features/rag/qaGenerator.ts
- backend/src/features/admin/admin.service.ts

Important behavior:

- QA generation is called after embedding and before marking done
- QA generation failure is logged as warning and pipeline still moves to done

Evidence:

- backend/src/features/rag/ingestDocument.ts:154 calls generateQaPairsForDocument
- backend/src/features/rag/ingestDocument.ts:157 logs QA GEN WARN
- backend/src/features/rag/ingestDocument.ts:159 updates step to done

### 2.2 QA Schema Exists

Table exists and is migrated:

- synthetic_qa_pairs in backend/src/db/schema.ts
- migration created in backend/drizzle/0000_lively_lyja.sql

So missing rows is likely operational/logic quality issue, not absent schema.

### 2.3 Quickfire Backend Exists But Frontend Is Not Integrated

Frontend quickfire route is placeholder/coming soon:

- frontend/src/features/quickfire/index.tsx

Backend quickfire routes/services are fully implemented:

- backend/src/features/quickfire/quickfire.routes.ts
- backend/src/features/quickfire/quickfire.service.ts

This mismatch means the backend feature cannot be fully exercised by users yet.

## 3. Why QA May Not Be Appearing In DB

## 3.1 Silent Non-Fatal QA Failures

Ingest marks done even when QA generation fails for all chunks.

- backend/src/features/rag/ingestDocument.ts:157
- backend/src/features/rag/ingestDocument.ts:159

Operational risk:

- admin sees done and assumes QA exists
- quickfire queries synthetic QA but finds little or none

## 3.2 Per-Chunk Failures Are Swallowed

qaGenerator loops each chunk and continues on generation errors.

- backend/src/features/rag/qaGenerator.ts:142 logs per-chunk fail
- backend/src/features/rag/qaGenerator.ts:143 continue

If model/provider rejects structured output repeatedly, final generated count can be zero with no pipeline failure.

## 3.3 QA Generation Is Not Measured As First-Class Metric

No persisted metrics today for:

- chunks attempted
- chunks skipped short token
- chunks failed generation
- rows inserted

Without this, root-cause diagnosis requires logs only.

## 3.4 Admin UI Does Not Display True QA Counts

Upload dashboard QA card is static placeholder.

- frontend/src/features/uploadDashboard/components/uploadDashboard.tsx:107

So UI does not reveal whether QA rows were generated.

## 4. Critical Issues Found In Quickfire (Must Fix)

## 4.1 Subject Is Hardcoded To Mathematics (Critical)

Quickfire student profile helper returns mathematics regardless of user context.

- backend/src/features/quickfire/quickfire.helpers.ts:27
- backend/src/features/quickfire/quickfire.helpers.ts:45

Impact:

- all quickfire sessions are math-scoped
- subject-topic fidelity is broken

## 4.2 Topic Is Not Part Of Quickfire Session Contract

Quickfire create session schema accepts difficulty/timer/count only (no topic).

- backend/src/features/quickfire/quickfire.schema.ts

Impact:

- cannot enforce QA history per subject-topic as requested
- cannot prevent topic-level repetition cleanly

## 4.3 Question Count Can Undershoot Requested Count

If synthetic QA path is selected, conversion failures can return fewer questions, with no guaranteed backfill.

- backend/src/features/quickfire/question-generator.ts:84
- backend/src/features/quickfire/question-generator.ts:86

Impact:

- sessions may start with fewer questions than requested

## 4.4 Incorrect Source Chunk Attribution

Fallback generator assigns sourceChunkId from first chunk to all generated questions.

- backend/src/features/quickfire/question-generator.ts:296

Impact:

- explanations and analytics use wrong context provenance

## 4.5 Solution Cache Lookup Bug

Solution retrieval checks any existing hint row with limit(1), then only reuses when hintNumber===0.

- backend/src/features/quickfire/hints-generator.ts:122
- backend/src/features/quickfire/hints-generator.ts:124

Impact:

- can miss existing solution row depending on row returned
- may regenerate unnecessarily

## 4.6 No Strong Duplicate Controls

Question selection uses random ordering over synthetic QA and random chunk picks; no semantic similarity gate or student-history filter is enforced.

Impact:

- repeated questions across sessions
- low perceived intelligence and engagement

## 5. Session Flow Alignment (What You Described vs Current)

You described target flow:

1. user creates session with subject/topic
2. grade from profile (/api/me)
3. first question shown with 4 choices
4. user submits answer
5. backend checks correctness
6. explanation shown; if wrong, show guidance and concept correction
7. maintain CRUD history per subject + topic

Current reality:

- tutoring session flow exists and is robust (JIT session creation on first message)
- quickfire flow exists backend-only and not integrated in frontend
- quickfire does not currently bind to topic, and subject is hardcoded

Files for current tutoring session JIT flow:

- frontend/src/features/tutoring/store/tutoring-store.ts
- frontend/src/lib/session-api.ts
- backend/src/features/session/session.service.ts
- backend/src/features/rag/rag.controller.ts

## 6. Production Architecture Proposal (Backend First)

## 6.1 Split QA Into Two Layers

Layer A: QA Bank Generation (offline/asynchronous at ingestion)

- Input: curriculum_chunks
- Output: reusable question bank rows with provenance and quality metadata

Layer B: Quiz Session Delivery (online per student)

- Input: session context (user, grade, subject, topic, history)
- Output: selected 4-option MCQs, attempt tracking, explanations

Reason:

- avoids runtime generation latency spikes
- supports strict dedup/history policies
- gives deterministic replay and analytics

## 6.2 Data Model Additions (Recommended)

1. qa_generation_jobs

- id, documentId, status, startedAt, finishedAt
- attemptedChunks, skippedChunks, failedChunks, generatedItems
- errorSample

2. qa_items

- id, chunkId, grade, subject, strand, subStrand
- questionStem
- options jsonb (A-D)
- correctOption
- explanationShort
- bloomsLevel
- difficultyScore
- qualityScore
- semanticHash
- questionEmbedding
- isActive

3. qa_item_history (student exposure log)

- id, userId, qaItemId, sessionId
- answeredAt, wasCorrect

4. qa_sessions (or reuse quickfire_sessions with extensions)

- topicId/topicLabel required
- generationMode (bank|hybrid|live_fallback)

5. qa_attempts (if separate from quickfire_questions)

- one row per delivered question attempt

## 6.3 Generation Pipeline (Chunk -> QA MCQ)

For each eligible chunk:

1. generate N candidate question stems + correct answers
2. generate distractors (A-D choices) with misconception constraints
3. validate structure and answer key consistency
4. run quality checks (dedup, ambiguity, context-grounding)
5. embed question stem and store qa_items

Validation gates:

- exactly 4 options, unique normalized option strings
- correct option present and non-ambiguous
- no “all of the above/none of the above” for lower grades
- minimum lexical diversity across options
- no copy-heavy overlap with chunk (copyright-safe paraphrase)

## 6.4 Dedup/Repetition Strategy

Use both lexical and semantic dedup:

- lexical fingerprint = normalize(questionStem)
- semantic threshold using cosine similarity over questionEmbedding

At generation time:

- reject near-duplicates globally in qa_items

At delivery time:

- exclude items already seen by same user in last X days for same subject/topic
- enforce intra-session novelty (no same subStrand back-to-back unless pool exhausted)

Fallback when pool exhausted:

- widen subStrand -> strand -> subject scope progressively
- mark item sourceScope in response so frontend can message clearly

## 6.5 Retrieval Strategy for QA Delivery

Given session context (grade, subject, topic, difficulty):

1. primary query over qa_items filtered by grade+subject+topic
2. rerank candidate items by relevance to topic label and recency of student exposure
3. apply diversity reranker (MMR-style) to avoid concept repetition
4. return first K as active quiz set

## 6.6 Answer Evaluation Strategy

For MCQ:

- correctness should be deterministic by correctOption
- AI explanation is enrichment, not source of truth

On submit:

1. atomic update if unanswered (prevent race/double submit)
2. compute correct/incorrect deterministically
3. request short explanation (with context) asynchronously or inline with timeout fallback
4. persist explanation text + rubric tags

Fallback explanation:

- deterministic template if model timeout/failure

## 6.7 Observability Requirements (Mandatory)

Add metrics and logs:

- qa_generation_attempted_chunks
- qa_generation_success_rows
- qa_generation_fail_rows
- qa_generation_duration_ms
- quiz_pool_hit_rate (bank vs fallback)
- duplicate_reject_count
- explanation_timeout_count

Admin UI should display:

- per-document QA generated count
- generation success ratio
- retry failed chunks action

## 7. Edge Cases Matrix

## 7.1 Ingestion / Generation

- chunk too short: skip with reason code short_chunk
- empty chunk text: skip invalid_input
- model timeout/rate-limit: retry with backoff then record failure
- partial generation returns malformed JSON: parse-repair once then fail
- duplicate questions inside same chunk: keep highest quality only
- repeated upload of same file: idempotency by fileHash + chunk fingerprint

## 7.2 Delivery

- no questions for topic: widen scope then return reason metadata
- no questions for subject/grade: return actionable 409 with admin guidance
- stale question item (deactivated): exclude from candidate set
- concurrency (same user opens 2 tabs): lock by qa_session status

## 7.3 Answering

- duplicate submit click: enforce one-time submit at DB layer
- invalid option payload: reject unless in {A,B,C,D}
- answer after timeout: mark late and accept/reject based on policy
- explanation model failure: return deterministic explanation

## 7.4 Student Experience

- repeated question frustration: enforce history filter
- trick/ambiguous distractors: quality score threshold + reviewer queue
- abusive prompt attempts in free text fields: sanitize/limit server-side

## 8. API Contract Proposal

## 8.1 Start QA Session

POST /api/qa/sessions
body:

- mode: quickfire
- subject
- topicId
- topicLabel
- difficulty
- questionCount

server derives:

- userId from auth
- grade from profile

response:

- qaSession
- questions[ ] with 4 options

## 8.2 Submit Answer

POST /api/qa/questions/:id/submit
body:

- selectedOption (A|B|C|D)
- timeSpentSeconds

response:

- isCorrect
- correctOption
- explanation
- remediationTip
- conceptTags

## 8.3 History CRUD

GET /api/qa/history?subject=&topicId=&cursor=
GET /api/qa/sessions/:id
DELETE /api/qa/sessions/:id
PATCH /api/qa/sessions/:id (abandon/complete)

## 9. Quickfire Simplification Plan (What To Keep / Merge / Remove)

Current quickfire feature has 10 files. If team convention is mostly 4 files per feature, this can be simplified.

Keep core 4-file shape:

1. quickfire.routes.ts
2. quickfire.controller.ts
3. quickfire.service.ts
4. quickfire.schema.ts

Merge/rehome candidates:

- merge backend/src/features/quickfire/session.operations.ts into quickfire.service.ts
- merge backend/src/features/quickfire/quickfire.helpers.ts into quickfire.service.ts (or small shared util file)
- merge backend/src/features/quickfire/types.ts into quickfire.schema.ts or a shared domain types file

Conditional (if adopting new QA domain):

- retire backend/src/features/quickfire/question-generator.ts after qa_items delivery service is stable
- retire backend/src/features/quickfire/hints-generator.ts and backend/src/features/quickfire/explanation-generator.ts in favor of unified qa-feedback service

Important: do not delete immediately. Deprecate in phases with integration tests first.

## 10. Immediate Fixes Before Full Redesign

Priority 0 (same sprint):

1. remove subject hardcode and pass subject/topic from session creation payload
2. enforce option enum validation for submitAnswer
3. guarantee questionCount by backfilling generation path
4. fix sourceChunkId attribution per generated question
5. make solution lookup query deterministic (where hintNumber=0)
6. persist QA generation counters and expose in admin documents API

Priority 1 (next sprint):

1. introduce qa_generation_jobs and admin QA metrics panel
2. implement dedup + student history filters
3. integrate real quickfire frontend page with backend APIs

Priority 2:

1. split out qa-items bank service
2. add evaluator jobs and quality scoring pipeline

## 11. Testing Strategy For This Feature

Backend integration tests (minimum):

- upload ingest -> document done -> synthetic QA count > 0 for known sample
- retry with skipQa false generates QA idempotently
- create qa session with subject/topic returns exact questionCount
- submit answer twice second call rejected
- repeated session for same topic excludes recently seen questions
- fallback path triggered when bank is exhausted

Load/chaos tests:

- concurrent uploads + QA generation rate limits
- answer submit bursts on same question

## 12. Final Recommendation

Treat QA as its own product surface, not a side-effect of RAG chat ingestion.

RAG retrieval for tutoring and QA generation for quizzes should share the same curriculum source of truth, but have independent reliability controls, observability, and quality gates.

That architecture will let you deliver:

- stable 4-choice quizzes
- strong per-topic progression
- anti-repetition behavior
- clear, trustworthy explanations
- predictable production operations

## Appendix A: Additional Research Notes

External references reviewed:

- Cohere rerank best practices: chunking behavior, thresholds, query/token limits, score interpretation
- Foundational RAG paper (Lewis et al., 2020)
- RAG survey (Gao et al., 2023/2024)
- Practical production RAG guidance from Pinecone (ingestion/retrieval/augmentation/evaluation framing)

Core alignment with this codebase:

- you already run hybrid retrieval + rerank in backend/src/features/rag/retriever.ts
- extending this rigor into QA generation/delivery quality controls is the missing production step
