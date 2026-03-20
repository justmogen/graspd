# Admin-Controlled Taxonomy Backend Plan

Date: 2026-03-20
Status: Approved for implementation in dev
Scope: Backend only (taxonomy, ingestion, RAG retrieval filters, quickfire readiness)

## 1. Confirmed Product Decisions

1. Taxonomy is fully admin-controlled for subjects and topics.
2. Subtopics/substrands are parser-derived from uploaded topic files (not admin CRUD).
3. Taxonomy is global (not workspace-scoped): grade + subject -> topics -> derived subtopics.
4. Empty topics should still be visible in student endpoints.
5. Runtime fallback widening is allowed.
6. Uploads will carry topic context and subtopic-aware document structure.

## 2. Architecture Direction (Unbiased Recommendation)

Use explicit taxonomy IDs as source of truth across ingestion and retrieval.
Do not derive student topic navigation from chunk text at runtime.

Reason:

- deterministic behavior
- admin flexibility without redeploy
- fewer parsing ambiguities in student UX
- strong long-term maintainability

Parsing should enrich metadata, not define primary taxonomy.

## 3. Data Model Plan

## 3.1 New taxonomy tables

1. subjects

- id (uuid)
- slug (unique)
- name
- isActive
- sortOrder
- createdAt
- updatedAt

2. topics

- id (uuid)
- subjectId (fk subjects.id)
- grade (int)
- code (optional, e.g. T1)
- name
- isActive
- sortOrder
- createdAt
- updatedAt
- unique(subjectId, grade, name)

3. topic_subtopics (derived catalog, not admin-authored)

- id (uuid)
- topicId (fk topics.id)
- code (e.g. 1.1, 2.4)
- name
- normalizedLabel
- sourceDocumentId (fk curriculum_documents.id, nullable)
- firstSeenAt
- lastSeenAt
- createdAt
- updatedAt
- unique(topicId, code)
- unique(topicId, normalizedLabel)

## 3.2 Add taxonomy foreign keys to content data

1. curriculum_documents

- subjectId (required)
- topicId (required)
- subtopicId (nullable, parser-derived primary subtopic for topic-focused file)

2. curriculum_chunks

- subjectId (required)
- topicId (required)
- subtopicId (nullable, parser-derived)
- subtopicCode (nullable string for parse diagnostics)
- parseConfidence (enum: exact, heuristic, none)

3. synthetic_qa_pairs

- subjectId, topicId, subtopicId (denormalized for fast filters)

Keep existing legacy string columns during migration. Remove after cutover.

## 4. API Plan (Backend)

## 4.1 Admin taxonomy routes

1. POST /api/admin/subjects
2. GET /api/admin/subjects
3. PATCH /api/admin/subjects/:id

4. POST /api/admin/topics
5. GET /api/admin/topics?subjectId=&grade=
6. PATCH /api/admin/topics/:id

Soft delete behavior:

- deactivate with isActive=false, do not hard-delete while linked content exists.

Derived subtopics query endpoint (read-only):

- GET /api/admin/topics/:topicId/subtopics

## 4.2 Replace student topics endpoint

Current topics discovery should be replaced by one taxonomy tree endpoint:

GET /api/rag/taxonomy?grade=&subjectId=

Response includes:

- subject metadata
- topics array
- each topic includes subtopics
- availability counters: documentCount, chunkCount
- includeEmpty=true by default (your decision)

Note:

- subtopics in this response come from parser-derived catalog (`topic_subtopics`).

## 4.3 Upload endpoint contract changes

POST /api/admin/upload multipart fields:

- file
- grade
- subjectId (required)
- topicId (required)
- contentType
- term, year, title

Validation:

1. topic belongs to subject and grade
2. reject mismatch before parsing
3. subtopic IDs are not accepted from admin input; they are derived from file headings.

## 5. Parsing and Chunking Strategy

## 5.1 Recommended source document structure

You should support two document types:

1. Topic-focused file (preferred for notes)

- File scoped to one topic
- Use repeated headings like:
  - Substrand 1.1: ...
  - Substrand 1.2: ...
  - Substrand 1.3: ...

2. Full-subject file (allowed)

- Top-level topic sections:
  - 1 Topic Name
  - 2 Topic Name
- Nested subtopics:
  - 1.1 Substrand Name
  - 1.2 Substrand Name
  - 2.1 Substrand Name

Recommendation:

- For best parsing accuracy, upload topic-focused files whenever possible.
- Full-subject files are acceptable but have higher ambiguity risk.

## 5.2 Subtopic parser rules

Parser should recognize all variants:

1. Substrand 1.1
2. Sub-strand 1.1
3. 1.1 Title
4. 2.4 Title

Normalization output:

- subtopicCode: 1.1
- displayLabel: title without numeric prefix
- upsert strategy:
  - exact code+name -> reuse existing derived subtopic row
  - code-only -> update name if needed
  - label-only -> create derived row with null code
  - none -> keep chunk subtopic nullable and mark parseConfidence=none

When a section is very large:

- split by token window/paragraph boundaries
- keep same subtopicId for all children chunks
- never cross subtopic boundary when chunking

## 5.3 Regex/normalization recommendation

For display cleanup, remove only leading numeric prefix and keyword:

- strip patterns like "Substrand 1.2", "Sub-strand 1.2", "1.2"
- keep the actual subtopic name

Keep code separately for metadata and analytics.

## 6. Retrieval and Quickfire Policy

## 6.1 Retrieval filters order

Mandatory retrieval filter order:

1. grade
2. subjectId
3. topicId
4. optional subtopicId
5. then semantic relevance/rerank

## 6.2 Fallback widening policy (approved)

Fallback widening order:

1. exact subtopic
2. same topic (any subtopic)
3. same subject+grade (other topics)

Safeguards:

- response includes wideningLevel so clients can indicate broader context was used
- cap widened questions per session to preserve topical relevance

## 6.3 Quickfire alignment

Quickfire session creation should require:

- subjectId
- topicId
- optional subtopicId selected from derived topic subtopics

Question pool retrieval uses same taxonomy filters and same widening policy.

## 7. Migration and Cutover Plan

## Phase A: Schema and dual write

1. Add taxonomy tables and foreign keys.
2. Keep existing legacy columns.
3. Update admin upload to accept IDs and write both new+legacy.

## Phase B: API switch

1. Add admin taxonomy CRUD routes.
2. Add new /api/rag/taxonomy endpoint.
3. Add read-only derived subtopics endpoint.
4. Migrate backend services to read taxonomy IDs first.

## Phase C: Parser hardening

1. Implement robust subtopic parser with confidence tags.
2. Add parse diagnostics in ingestion logs and document row stats.

## Phase D: Retrieval and quickfire enforcement

1. Enforce taxonomy filters in retriever and quickfire generators.
2. Add fallback widening and telemetry.

## Phase E: Cleanup

1. Remove dead topic derivation logic and obsolete endpoint.
2. Remove hardcoded subject/topic constants unused after migration.
3. Drop legacy columns after verification.

## 8. Dead Code and Lean Cleanup Targets

1. Remove old topic endpoint and controllers after /api/rag/taxonomy cutover.
2. Remove hardcoded topic maps in tutoring/quickfire backend paths.
3. Consolidate repeated subject validation enums into a shared schema module.
4. Delete unused helpers after migration finalization.

## 9. Observability and Quality Gates

## 9.1 Required metrics

1. parse_subtopic_exact_match_rate
2. parse_subtopic_heuristic_match_rate
3. parse_subtopic_unmatched_rate
4. retrieval_widening_rate
5. quickfire_widening_rate
6. cross-topic retrieval leakage rate

## 9.2 Required logging fields

- documentId, chunkId, grade, subjectId, topicId, subtopicId
- subtopicCodeExtracted, parseConfidence, wideningLevel

## 10. Immediate Implementation Backlog (Backend)

1. Create taxonomy DB schema + migrations.
2. Add admin taxonomy CRUD feature module.
3. Add derived subtopics catalog + upsert logic from parser.
4. Update admin upload schema/controller/service for taxonomy IDs.
5. Update ingestion to persist taxonomy IDs on documents/chunks.
6. Add subtopic parser normalization and confidence tagging.
7. Build /api/rag/taxonomy endpoint and deprecate old topics endpoint.
8. Update retriever filter contract to use IDs.
9. Update quickfire creation/query services to use taxonomy IDs + widening policy.
10. Add integration tests for taxonomy constraints and retrieval correctness.
11. Remove dead code from old topic derivation path.

## 11. Final Recommendation On File Structuring

Best structure for reliable parsing and cleaner operations:

1. Prefer one topic per uploaded notes file.
2. Within that file, structure sections as Substrand x.y blocks.
3. Keep subtopic codes stable over time (1.1 should not be renamed to 1.4 later).
4. If you upload a full-subject master file, keep strict numeric hierarchy and headings.

This gives highest parsing confidence, lowest ambiguity, and easiest long-term maintenance for tutoring + quickfire.
