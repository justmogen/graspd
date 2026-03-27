# RAG Concerns Before Rewrite (Unbiased Gap Analysis)

Date: 2026-03-20
Scope: Compare current backend RAG with advanced retrieval-native research patterns and identify risks before large cleanup/rewrite.

## 1. Brutal Summary

Your current system is good for a startup-stage production RAG, but it is not yet a retrieval-native, enterprise-grade architecture in the Google/DeepMind sense.

Current state (honest score):

- Retrieval quality architecture: 7.8/10
- Runtime reliability/observability: 6.2/10
- Data pipeline rigor for QA: 5.8/10
- Cost governance and eval maturity: 5.0/10

Main reality:

- You already have hybrid retrieval + RRF + rerank (strong).
- You do not yet have robust eval loops, strict QA stage guarantees, or iterative retrieval strategies.
- Current cleanup ambition is good, but risky if done without a hard sequencing contract.

## 2. What You Already Do Well

1. Hybrid retrieval + RRF + rerank

- semantic search + lexical search + RRF + Cohere rerank
- this is a legitimate best-practice baseline.

2. Query rewriting + intent classification

- intent-driven bucket weighting is meaningful and improves routing quality.

3. Structured ingestion pipeline

- parse -> chunk -> embed -> QA pipeline steps exist with progress tracking.

4. Topic/subtopic direction is now moving correctly

- taxonomy IDs are being introduced and parser-derived subtopics are supported.

## 3. Gaps vs Advanced Research Patterns

## 3.1 Retrieval-native training gap (REALM/RETRO style)

Research pattern:

- retriever and generator co-evolve via pretraining/fine-tuning.

Current:

- external retriever + external generator orchestration at inference only.

Assessment:

- This is normal for application teams and acceptable.
- Not a blocker, but means you must compensate with stronger pipeline/eval controls.

## 3.2 Iterative retrieval/reasoning gap (IterDRAG-style)

Research pattern:

- multi-step retrieve -> reason -> retrieve loops.

Current:

- one-shot retrieve + single rerank pass.

Impact:

- weaker for complex multi-hop questions.

Recommendation:

- add optional step-2 retrieval only for complex intent buckets (not global, to control cost).

## 3.3 Query transformation depth gap

Research pattern:

- decomposition, expansion, routing, HyDE-style retrieval variants.

Current:

- single rewrite + intent classification.

Impact:

- good baseline, but brittle on ambiguous/multi-part prompts.

Recommendation:

- add optional decomposition for exam/check_work intents.

## 3.4 Evaluation and RAG Ops gap

Research pattern:

- faithfulness/precision/recall metrics and benchmark sets.

Current:

- no formal retrieval+generation evaluation framework enforced in code.

Impact:

- hard to prove improvements and detect regressions during refactor.

Recommendation:

- establish offline golden set and automated retrieval/generation scoring before major cleanup.

## 3.5 QA generation stage reliability gap

Current critical issue:

- ingestion can mark done even if QA generation fails or yields near-zero output.

Impact:

- operationally misleading state and weak quickfire readiness.

Recommendation:

- enforce explicit qa_partial / qa_failed state and persisted counters.

## 3.6 Topic-filter correctness gap in retriever

Current:

- retriever still filters by grade + subject string + content type primarily.

Needed:

- grade + subjectId + topicId + optional subtopicId as first-class filters.

Impact:

- topic leakage risk and lower relevance in topic-specific tutoring/quickfire.

## 4. Concerns About “Delete Legacy Immediately” Strategy

You can do aggressive cleanup now (good instinct), but only if done with strict sequence.

## 4.1 Deleting old drizzle migrations

If DB will be reset and no environment needs historical migration replay:

- acceptable to rebaseline migration history.

Risk if not:

- broken reproducibility for teammates/CI/staging.

Required discipline:

1. create one baseline schema migration from the new architecture
2. reset DB in dev
3. verify fresh setup from zero works in one command

## 4.2 Deleting compatibility fields too early

Risk:

- retrieval, QA generation, quickfire, and admin routes may still reference old fields.

Rule:

- remove legacy only after grep-based proof that references are gone and tests pass.

## 4.3 Removing image pipeline now

Given your direction, this is correct.
But removal must be complete and atomic:

1. schema: drop image-related enums/columns/table and references
2. ingestion: remove captioning branch + skipImages options
3. retrieval: remove image join and image output model
4. routes/admin: remove image toggles from validation and retry APIs
5. docs/tests: remove image assumptions

Partial removal will leave dead branches and invalid pipeline steps.

## 5. Specific Efficiency/Accuracy Improvements You Should Make Next

Priority A (must-have before further big refactor):

1. Add strict QA stage output accounting

- chunks_seen, chunks_eligible, chunks_failed, qa_rows_inserted.

2. Move retriever to taxonomy-ID filtering

- require topic filters for tutoring and quickfire flows.

3. Add duplicate guards in QA bank

- lexical hash + semantic threshold.

4. Add small benchmark set for regression safety

- retrieval top-k relevance checks for ~50 canonical queries.

Priority B (high-value):

1. Add multi-query expansion for difficult intents
2. Add secondary retrieval pass for multi-hop questions
3. Add explanation caching and fallback templates

Priority C (advanced):

1. selective iterative retrieval loops for complex prompts
2. confidence-weighted source support display for tutor responses

## 6. Is Your RAG Better or Worse Than the Research Stack?

Direct answer:

- Worse than Google research stack in depth and scale (expected; different resources).
- Better than many startup RAG systems because your hybrid retrieval + rerank foundation is already solid.

What matters:

- you do not need REALM/RETRO complexity to ship strong product outcomes.
- you do need stricter retrieval filters, QA reliability guarantees, and evaluation discipline.

## 7. Recommended Rewrite Guardrails (so cleanup stays safe)

1. One architecture source of truth (this doc + implementation plan).
2. One migration baseline strategy decided before schema deletes.
3. No mixed old/new pipeline states after each PR.
4. Every removed module must have grep validation proving zero references.
5. Every stage change must include integration tests.

## 8. Practical Recommendation Before Continuing “First Changes”

Proceed, but with this exact order:

1. Lock new target schema and generate clean baseline migration plan.
2. Remove image pipeline end-to-end in one pass.
3. Switch retriever and QA to taxonomy ID filters.
4. Enforce QA stage strictness and counters.
5. Remove legacy code immediately after each verified stage.

This gives you the clean codebase you want without silent behavior regressions.
