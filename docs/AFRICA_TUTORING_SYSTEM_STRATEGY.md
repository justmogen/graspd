# Africa Tutoring System Strategy (Kenya-First, OpenMAIC-Informed)

Date: 2026-03-22
Owner: Product + Engineering
Context: Graspd monorepo, OpenMAIC research, Kenya launch focus

## 1. Direct Answer: Is this too much at once?
Yes, it is too much if built as one release.

You are currently trying to ship at least six products at once:
- tutoring assistant
- quickfire assessments
- calendar/reminders
- workspace knowledge assistant (NotebookLM-like)
- source-to-course generator
- source-to-podcast generator

This is strategically risky for speed and quality.

Recommendation:
- Keep everything in vision.
- Ship only a focused core now.
- Gate advanced features behind clear phase boundaries.

## 2. What to Keep, Delay, or Remove (for now)

### Keep now (must-have)
- Tutoring with strong RAG grounding by grade + topic
- Dual-mode tutoring: Direct Ask & Solve AND Guided Lesson Generation
- Session history and continuity
- Voice loop (STT -> reasoning -> TTS)
- Quickfire (lightweight, tightly scoped)
- Calendar reminders for tutoring + quickfire sessions

### Delay to phase 2
- Full exam feature set (if quickfire already exists)
- Complex multi-agent classroom behaviors (AI classmates)
- Heavy source-to-course generation for all users

### Keep only in Workspace (not in core tutoring yet)
- User file uploads
- NotebookLM-like source Q&A
- Podcast generation from uploaded/approved sources

### Remove (or avoid) for MVP
- Duplicate assessment surfaces (quickfire + exam + quiz engine all at once)
- Open-ended UI complexity copied from OpenMAIC

Decision:
- Do NOT remove examinations permanently.
- Move exams to later phase after quickfire proves usage and retention impact.

## 3. Product Positioning (Kenya first, Africa next)

### Launch positioning
- Primary: CBC-aligned Kenya tutoring assistant by grade/topic
- Secondary: quickfire practice and scheduled revision reminders
- Premium add-on later: Workspace (sources, podcasts, generated mini-courses)

### Expansion positioning
- Add curriculum packs as pluggable datasets:
  - Kenya CBC (default)
  - International schools in Kenya (Cambridge, IB, etc.)
  - Additional African national curricula over time

## 4. Tutoring UX Direction (OpenMAIC logic, not OpenMAIC UI)

You should not copy their UI layout. You should copy their logic architecture.

### Recommended UX model
- Single primary learning canvas (center-first)
- Mode switch at top: Ask & Solve (instant) | Guided Lesson (generated flow)
- Compact top input bar with structured selectors:
  - Curriculum
  - Grade
  - Subject
  - Topic
  - Optional subtopic
- Context drawer (collapsible) instead of fixed left-right heavy panels
- Session history available, but secondary

### Topic vs subtopic selection
Recommendation:
- Allow both.
- If subtopic selected, use strict retrieval filters.
- If only topic selected, use broader retrieval + stronger reranking.
- In Ask & Solve mode, allow users to ask immediately even before choosing subtopic.
- In Guided Lesson mode, require at least topic selection before generation.

This gives flexibility without blocking users when subtopic taxonomies are incomplete.

## 5. RAG Strategy for Accuracy and Coverage

### Core rule
- If curriculum metadata exists, retrieval must be curriculum-filtered first.
- If no curriculum content exists, fallback to general LLM + explicit confidence notice.

### Fallback policy
1. curriculum-specific retrieval (best)
2. national/general educational corpus retrieval
3. model-only response with caution label

### Safety
- Never represent fallback model-only answers as curriculum-grounded facts.

## 6. Copyright and Content Policy Strategy

### Use now
- public domain curriculum standards
- internally authored content
- licensed/open educational resources

### Avoid now
- textbook scraping without rights
- uploading copyrighted PDFs into shared generation pipelines without legal controls

### For workspace uploads
- make uploads private per user/workspace
- add terms confirmation for user-owned rights
- avoid cross-user retrieval reuse by default

## 7. Workspace as NotebookLM-like Layer

Treat Workspace as a separate product lane.

### Workspace goals
- source ingestion (documents, notes, links)
- source-grounded Q&A
- source-to-podcast generation
- optional source-to-course generation (reusing tutoring pipeline)

### What this means architecturally
- Core tutoring RAG stays curriculum-first and stable
- Workspace RAG is source-first and user-scoped
- Shared orchestration engine can be reused, but with different retrieval sources

## 8. Big File Policy (important)

Do not start with unlimited file ingestion.

Start policy:
- max file size per upload: conservative limit
- max files per workspace: conservative cap
- async ingestion jobs for heavy files
- chunking + summarization pipeline
- background status updates (queued/running/completed/failed)

Reason:
- prevents infra cost spikes
- avoids poor UX from long blocking requests

## 9. Architecture Tree (Target State)

```text
Graspd (Kenya-first EdTech Platform)
├── Core Learning (Phase 1)
│   ├── Tutoring
│   │   ├── Selector Context (curriculum/grade/subject/topic/subtopic)
│   │   ├── Interaction Modes
│   │   │   ├── Ask & Solve (direct questions, no generation required)
│   │   │   └── Guided Lesson (outline -> content -> actions)
│   │   ├── RAG Pipeline (rewrite -> retrieve -> rerank -> respond)
│   │   ├── Action Runtime (speech/hint/quiz/video actions)
│   │   └── Voice Loop (STT -> reason -> TTS)
│   ├── Quickfire
│   │   ├── Session Generation
│   │   ├── Real-time Evaluation
│   │   └── Progress + Review
│   └── Calendar & Reminders
│       ├── Tutoring Plans
│       ├── Quickfire Schedules
│       └── Notifications
│
├── Workspace (Phase 2)
│   ├── Source Ingestion
│   │   ├── Upload/API import
│   │   ├── Parsing/chunking/indexing
│   │   └── Rights + size guardrails
│   ├── Source Q&A (NotebookLM-like)
│   ├── Podcast Generation
│   └── Source-to-Course Generation
│
├── Assessment Expansion (Phase 3)
│   ├── Exams (deferred)
│   ├── Benchmark analytics
│   └── Remediation loops
│
└── Curriculum Packs (continuous)
    ├── Kenya CBC (default)
    ├── International in Africa (Cambridge/IB)
    └── Other African curricula
```

## 10. What to Borrow from OpenMAIC Immediately

Borrow now:
- staged generation contracts (outline -> content -> actions)
- deterministic action execution runtime
- async job model for heavy generation
- placeholder media replacement architecture
- robust parser fallback chain

Do not borrow now:
- full UI style
- full multi-agent classroom with AI students
- all scene types at once

## 11. 90-Day Execution Plan

### Days 1-30 (Core stability)
- Add explicit dual-mode UX contract: Ask & Solve default, Guided Lesson optional
- Introduce action schema in tutoring responses
- Add parser hardening for structured outputs
- Implement minimal action runtime in tutoring UI
- Add reminder scheduling for tutoring + quickfire

### Days 31-60 (Depth)
- Add async generation jobs for heavy flows
- Add media placeholder/replacement pipeline
- Add video action support in tutoring runtime
- Improve retrieval fallback labeling

### Days 61-90 (Workspace beta)
- Launch workspace ingestion with strict limits
- Add source-grounded chat
- Add podcast generation from selected sources
- Add source-to-course generation (beta, limited)

## 12. Final Product Critique

Your direction is strong, but scope discipline is now your biggest success factor.

Best move:
- Build a best-in-class tutoring core for Kenya first.
- Add workspace intelligence as a separate lane.
- Defer broad exam platform and complex multi-agent simulation until core retention and learning outcomes are proven.

If you execute this order, you can still achieve the full vision without collapsing velocity.
