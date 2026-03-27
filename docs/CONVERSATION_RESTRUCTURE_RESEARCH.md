# Conversation Restructure Research

Date: 2026-03-26
Author: Architecture review

## 1) Executive summary

- Yes, modern LLM products still model conversation state explicitly, but they do not always call it "session" in the data model.
- The common production pattern is:
  - durable conversation container (thread/conversation/chat)
  - append-only message/event items
  - optional live/realtime transport session (short-lived connection state)
- For Graspd, you can remove the current `student_sessions` table if you move to a "conversation-first" model and attach metadata to conversations/events. This is feasible.
- Recommended for a lean codebase: keep one durable container table (rename from sessions to conversations) and one event/message table. Remove feature-specific session complexity and move to a small, explicit state model.

## 2) Research findings from public docs

Important limitation: internal architecture for Google products (Gemini app) or ChatGPT product internals is not public. The findings below are from public API documentation and migration guides.

### 2.1 OpenAI public API model

From OpenAI docs:

- Base text generation is stateless per request unless you pass prior context.
- Conversation state can be managed in three ways:
  - client-managed history (send full history each turn)
  - `previous_response_id` chaining
  - durable `conversation` object via Conversations API
- OpenAI migration guidance moves from old Assistants/Threads/Runs toward Prompts + Conversations + Responses.
- Conversations store generic "items" (messages, tool calls, tool outputs), not only user/assistant text.

Architectural implication:

- "Session" as a product concept is optional.
- Durable conversation object + append-only items is first-class and simpler.

### 2.2 Google Gemini API and Vertex model

From Google Gemini/Vertex docs:

- Multi-turn chat in SDK is mainly convenience over repeated `generateContent` calls.
- For multi-turn requests, full history is sent in `contents` (or otherwise managed by app-side state/caching).
- Live API introduces a different concept of session: persistent streaming connection with session lifetime, resumption tokens, and context compression.

Architectural implication:

- Durable conversation state and transport session are separate concerns.
- Realtime "session" should not be overloaded as your durable user thread model.

### 2.3 Industry consensus pattern

Across major providers and production systems:

- Durable object: conversation/thread/chat (long-lived, user-visible).
- Durable children: messages/events/items (append-only timeline).
- Ephemeral object: transport/realtime session (short-lived websocket/audio stream).

This means your lean target should be conversation + events as core truth.

### 2.4 OpenMAIC deep dive: how user chat input is handled

From the OpenMAIC code in this repository:

- OpenMAIC uses multiple state layers for different responsibilities:
  - Browser `sessionStorage` for generation flow state (`generationSession`) while creating lesson/video artifacts.
  - IndexedDB (Dexie) for persistent local stage/scenes/chat sessions.
  - Stateless server endpoint for runtime multi-agent chat (`/api/chat`) where client sends full state each request.
- User chat input path (PBL):
  - UI appends user message locally first.
  - Hook sends current message plus recent message window (`recentMessages`) to `/api/pbl/chat`.
  - Server builds a system prompt from agent prompt + issue context + recent window and returns one model reply.
- Runtime orchestration path:
  - `/api/chat` is explicitly stateless SSE.
  - Request includes full message history and current app state (`storeState`).
  - Client interruption aborts fetch; server does not maintain durable runtime session state.

Architectural implication from OpenMAIC:

- OpenMAIC separates:
  - durable/local workflow state (course/build artifacts, local chats)
  - request-time orchestration state (stateless runtime chat)
  - transport stream lifecycle (SSE request lifetime)
- This aligns with the recommendation in this document: do not overload one "session" concept for everything.

## 3) Graspd current state (observed)

Current backend pattern:

- `student_sessions` table in `backend/src/db/session.schema.ts`
- `conversation_messages` table in `backend/src/db/conversation.schema.ts` with FK to session
- `/api/sessions/:id/messages` exposed via conversation routes
- RAG ask flow optionally accepts `sessionId` and persists exchanges when present

What this currently does well:

- clear ownership anchor
- easy cascade delete
- straightforward message retrieval by session

Where it is heavier than needed:

- name/semantics mismatch: "session" currently functions as durable thread container
- some metadata belongs to conversation/thread intent, not a transport session
- additional branching in RAG path around optional session semantics

## 4) Can we remove sessions?

Yes, with two interpretations.

### Option A: Remove only the concept name (recommended)

- Keep the container table, but rename `student_sessions` -> `conversations`.
- Keep `conversation_messages`, change FK to `conversation_id`.
- API becomes `/api/conversations/:id/messages`.
- Behavior is almost unchanged, but architecture becomes clean and future-proof.

Pros:

- very low risk
- minimal migration complexity
- immediate clarity for new developers

Cons:

- still two core tables (container + messages), though this is usually correct

### Option B: Remove container table entirely (aggressive lean)

- Drop `student_sessions`.
- Put ownership and indexing fields directly on each message/event row.
- Conversation identity derived from `thread_key` (UUID generated client/server).

Pros:

- fewer tables and joins
- maximal simplification in schema count

Cons:

- harder lifecycle operations (title, archive, pin, sharing, permissions, analytics rollups)
- harder to attach stable thread metadata without duplicate writes
- deletion and retention policies become more complex at scale

Verdict:

- Option B is possible but not ideal for tutoring product growth.
- Option A gives 80% simplification with much lower risk.

## 5) Recommended lean target architecture

### 5.1 Data model (minimum durable core)

1. `conversations`

- `id` (uuid pk)
- `user_id`
- `title` (nullable)
- `grade`
- `subject_id` (nullable for general mode)
- `topic_id` (nullable)
- `mode` (`ask_solve`, `guided`, optional enum)
- `created_at`, `updated_at`, `archived_at` (nullable)

2. `conversation_events` (rename from messages if you want tool calls later)

- `id` (uuid pk)
- `conversation_id` fk
- `role` (`user`, `assistant`, `tool` optional)
- `event_type` (`message`, `tool_call`, `tool_result`, `system_note`)
- `content` (jsonb/text)
- `metadata` (jsonb: intent, retrieval stats, latency, citations)
- `idempotency_key` (unique per conversation)
- `created_at`

Optional:

- `conversation_snapshots` for compaction/summaries in long threads

### 5.2 Service boundaries

- Conversation service:
  - create/list/archive/rename conversations
  - append/read events
- RAG service:
  - rewrite/retrieve/generate only
  - no ownership logic beyond receiving valid `conversation_id`
- Transport service (future voice/live):
  - websocket/audio session lifecycle
  - no durable state ownership

### 5.3 API surface (lean)

- `POST /api/conversations`
- `GET /api/conversations`
- `GET /api/conversations/:id/events`
- `POST /api/conversations/:id/messages` (or `/events`)
- `POST /api/rag/ask` with required `conversationId`

Remove dual-mode ambiguity:

- avoid "maybe sessionId, maybe history" in production route contracts
- for internal/testing route, keep a single separate stateless endpoint if needed

### 5.4 Compatibility with future OpenMAIC-style lesson-video generation

Yes, the above architecture still works if you add OpenMAIC-like lesson-based video generation later.

Use a three-lane model:

1. Durable tutoring lane (server DB)

- `conversations`
- `conversation_events`
- Purpose: student learning continuity, tutoring analytics, retrieval continuity, teacher/admin traceability.

2. Generation workflow lane (job/pipeline state)

- `generation_jobs`
- `generation_job_events`
- Optional artifact tables (`lesson_artifacts`, `media_assets`).
- Purpose: long-running lesson/video build lifecycle, retries, resumability.

3. Live interaction lane (ephemeral)

- SSE/WebSocket request lifecycle metadata only.
- No durable ownership model here.

Design rule:

- Chat messages that are pedagogically relevant become `conversation_events`.
- Pipeline logs/progress become `generation_job_events`.
- Do not force generation progress rows into tutoring conversation tables.

## 6) Refactor plan to get very lean

### Phase 0: freeze and baselines (1 day)

- Add architecture decision record in docs.
- Snapshot key metrics:
  - p95 ask latency
  - DB query counts per ask
  - error rate in persistence
- Add migration feature flag: `USE_CONVERSATION_MODEL=true`.

### Phase 1: semantic rename without behavior changes (2-3 days)

- Introduce new table names and API aliases:
  - `student_sessions` -> `conversations` (or create view/compat layer)
  - route alias `/api/conversations/*`
- Keep old `/api/sessions/*` temporarily as compatibility layer.
- Rename service symbols and DTOs from session to conversation.

Exit criteria:

- no behavior regressions
- frontend fully switched to conversation naming

### Phase 2: collapse optionality in ask flow (2-4 days)

- Make `conversationId` mandatory in primary ask endpoint.
- Create explicit stateless endpoint for experiments only:
  - `POST /api/rag/ask-stateless` (no persistence)
- Remove fallback paths that infer history from two different sources.

Exit criteria:

- one clear production path
- lower branching complexity in controller

### Phase 3: event-first timeline cleanup (3-5 days)

- Decide whether to keep `conversation_messages` or rename to `conversation_events`.
- Move metadata to JSONB and validate shape in code.
- Add idempotency uniqueness and indexes by `(conversation_id, created_at)`.

Exit criteria:

- supports text today and tool/voice events tomorrow
- no schema coupling to deferred features

### Phase 4: prune dead code and compatibility (1-2 days)

- Remove `/api/sessions/*` compatibility routes.
- Delete old schema aliases and obsolete migration code.
- Remove now-unused session enums/mode fields if not needed.

Exit criteria:

- only conversation vocabulary remains
- no stale imports/references

## 7) If you insist on removing container table entirely

Use this only if strict minimalism is the top priority.

Plan:

1. Add `thread_key` to message/event rows.
2. Backfill each existing message with its parent session id as `thread_key`.
3. Move title and conversation metadata to a materialized projection table or cache.
4. Change all reads to group by `thread_key`.
5. Remove `student_sessions` FK and drop table.

Guardrails:

- introduce a projection read-model for list view performance
- keep archive/delete semantics explicit
- run load tests; this model often regresses UX queries (list threads, rename, pin)

## 8) Recommended decision for Graspd

Pick Option A now:

- rename session -> conversation
- keep container + events
- make `conversationId` mandatory in production ask
- keep one optional stateless endpoint for quick experiments

Why this is best for your current goals:

- leaner code and naming immediately
- minimal risk while you are already deferring multiple features
- preserves future capability for voice, tools, analytics, and tutor memory

With OpenMAIC-style features later:

- keep Option A for tutoring core
- add separate generation job/event model
- bridge with `source_context` references (conversation id, scene id, job id) instead of coupling schemas

## 9) Concrete next sprint checklist

- [ ] Add ADR: "Session-to-Conversation refactor"
- [ ] Create migrations for `conversations` naming and FK updates
- [ ] Add `/api/conversations` routes and deprecate `/api/sessions`
- [ ] Update frontend API client contracts to `conversationId`
- [ ] Split `rag.controller.ts` into orchestrator + persistence adapter
- [ ] Add integration tests:
  - create conversation
  - append/retrieve messages
  - ask with required conversationId
  - idempotent duplicate prevention
- [ ] Delete compatibility code after one release cycle

## 10) Sources consulted

- OpenAI: Conversation state guide
  - https://developers.openai.com/api/docs/guides/conversation-state
- OpenAI: Assistants migration guide (Threads -> Conversations, Runs -> Responses)
  - https://developers.openai.com/api/docs/assistants/migration
- Google Gemini API: Text generation and multi-turn chat notes
  - https://ai.google.dev/gemini-api/docs/text-generation
- Google Gemini Live API: Session management (lifetime, resumption, compression)
  - https://ai.google.dev/gemini-api/docs/live-api/session-management
- Vertex AI Gemini inference model reference
  - https://docs.cloud.google.com/vertex-ai/generative-ai/docs/model-reference/inference

- OpenMAIC code references (local repository deep dive)
  - OpenMAIC/app/api/chat/route.ts (stateless SSE chat endpoint)
  - OpenMAIC/lib/orchestration/stateless-generate.ts (stateless multi-agent orchestration)
  - OpenMAIC/app/api/pbl/chat/route.ts (message + recent window prompt assembly)
  - OpenMAIC/components/scene-renderers/pbl/use-pbl-chat.ts (client sends recent messages)
  - OpenMAIC/app/page.tsx and OpenMAIC/app/generation-preview/page.tsx (generationSession in sessionStorage)
  - OpenMAIC/lib/utils/database.ts and OpenMAIC/lib/utils/stage-storage.ts (IndexedDB durability model)

## Appendix A: Mapping from current to target

Current -> Target

- `student_sessions.id` -> `conversations.id`
- `conversation_messages.session_id` -> `conversation_events.conversation_id`
- `/api/sessions/:id/messages` -> `/api/conversations/:id/events`
- `sessionId` in ask payload -> `conversationId` required

This mapping allows incremental migration without a big-bang rewrite.
