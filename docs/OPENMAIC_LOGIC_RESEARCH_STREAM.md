# OpenMAIC Logic Research (Streaming Notes)

Last updated: 2026-03-22
Repository analyzed: https://github.com/THU-MAIC/OpenMAIC
Focus: feature logic, orchestration, media pipeline, runtime behavior (auth excluded)

## Streaming Update 1 - System Logic Map

### 1) What this project is architecturally
OpenMAIC is a full-stack interactive classroom generator where the core pattern is:
- generate a lesson structure first
- generate detailed per-scene content second
- generate executable actions third
- generate assets (image/video/audio) as support artifacts
- run everything through a playback engine that executes actions as a timeline

This is not just chat + slides. It is an action-driven runtime with multi-agent orchestration and media generation integrated into one loop.

### 2) Core subsystem boundaries
- Next.js API routes are thin entry points for generation, media, and classroom jobs.
- lib/generation handles two-stage lesson generation and scene assembly.
- lib/orchestration handles multi-agent director graph logic.
- lib/media and lib/audio abstract provider differences behind unified interfaces.
- lib/server manages async classroom generation jobs and persistence.
- lib/playback + lib/action are runtime execution engines that consume generated actions.

### 3) End-to-end pipeline (high-level)
1. User gives requirement (and optional PDF context).
2. Outline stream endpoint produces scene outlines incrementally.
3. For each outline, scene content is generated.
4. For each scene, actions are generated (speech, spotlight, whiteboard, discussion, video play, etc.).
5. Optional media generation resolves placeholder assets into real URLs/files.
6. Optional TTS generation produces audio files for speech actions.
7. Final classroom is persisted and served via classroom/media routes.
8. Playback engine executes scene actions in order and supports interruption/discussion mode.

### 4) Why this design is strong
- It decomposes generation complexity into stages (outline -> content -> actions).
- It keeps model-facing uncertainty isolated in generation layer, while runtime is deterministic.
- It allows feature toggles (image/video/TTS/web-search/agent mode) without changing pipeline shape.
- It uses provider abstraction so swapping vendor APIs does not ripple through the app.

### 5) Key files that define this architecture
- app/api/generate/scene-outlines-stream/route.ts
- app/api/generate/scene-content/route.ts
- app/api/generate/scene-actions/route.ts
- lib/generation/outline-generator.ts
- lib/generation/scene-generator.ts
- lib/server/classroom-generation.ts
- lib/server/classroom-media-generation.ts
- lib/playback/engine.ts
- lib/action/engine.ts

---
Next updates will drill into:
- exact classroom job lifecycle
- voice generation and ASR integration logic
- video generation path and whether slicing exists
- media persistence/proxying and runtime consumption
- reusable implementation patterns for your own project

## Streaming Update 2 - Async Classroom Job Lifecycle (Server)

### 1) Why they use a job model
OpenMAIC treats full classroom generation as a long-running workflow (outline + scenes + media + TTS). Instead of keeping one HTTP request open for minutes, it uses submit-then-poll.

### 2) Submit and poll flow
1. POST to generate-classroom creates a short job record and returns 202 with poll URL.
2. The actual generation starts in background (using after hook).
3. Client polls jobId route every ~5 seconds.
4. Job state moves queued -> running -> succeeded or failed.
5. Progress fields include step, percent, scenesGenerated, and message.

This keeps frontend responsive and avoids timeout pressure.

### 3) Server generation step sequence
From classroom-generation logic, the server orchestrates this order:
1. Resolve model and provider key (fail fast if missing).
2. Optional web search enrichment.
3. Generate outlines.
4. Generate scenes in sequence (content then actions per outline).
5. Optional media generation phase for placeholders.
6. Optional TTS phase for speech actions.
7. Persist full classroom payload.

Important detail: media and TTS failures are logged and tolerated (pipeline continues), while fatal outline/scene failure can terminate generation.

### 4) Reliability details worth copying
- Per-job mutex in job store to avoid race conditions on file updates.
- Stale job detector (running too long without progress update) auto-marks failed.
- Explicit progress callbacks from generator to job store.
- Running-jobs in-memory map prevents duplicate runner execution for same jobId.

### 5) Files that matter for this lifecycle
- app/api/generate-classroom/route.ts
- app/api/generate-classroom/[jobId]/route.ts
- lib/server/classroom-job-store.ts
- lib/server/classroom-job-runner.ts
- lib/server/classroom-generation.ts

## Streaming Update 3 - Voice, Video, and Media Logic

### 1) Voice generation (TTS) architecture
OpenMAIC has two TTS paths by design:
- client scene-level generation for interactive editing flow
- server classroom-level generation for final persisted classroom assets

Shared principles:
- browser-native TTS is explicitly excluded from server route
- long speech is split into smaller speech actions before synthesis
- audio files are attached back to speech actions through audioId/audioUrl

Server path behavior:
- picks first configured server TTS provider (non browser-native)
- generates audio per speech action
- writes files to classroom audio directory
- mutates actions with serving URL references

Client path behavior:
- calls tts API per speech action
- converts base64 audio to Blob
- stores in IndexedDB for local playback

### 2) ASR behavior
ASR is provider-abstracted in lib/audio, but the key product logic is that voice input is transformed to text and fed back into discussion/live interaction flow. This keeps conversation engine text-native even when input/output is voice.

### 3) Video generation logic
Video route is provider-dispatch + normalization:
- validates provider/model/key/base URL
- applies SSRF checks for custom base URLs in production
- normalizes duration/aspect/resolution to provider-supported values
- calls adapter based on provider id (seedance, kling, veo)
- returns generated result URL/metadata

Critical design choice:
- video generation is per media request tied to scene outline, not global timeline rendering.

### 4) Slice-video finding
There is no explicit post-generation slice-video subsystem in this repository.

Closest equivalent to slicing:
- scene-level segmentation: each scene can request its own video prompt
- playback plays generated clip as a whole action

So they segment by content planning stage (multiple videos across scenes), not by cutting one long video into short clips afterward.

### 5) Media orchestration and caching
Frontend media orchestrator:
- scans outlines for media requests
- enqueues tasks in Zustand store
- calls image/video APIs
- fetches output blobs (with proxy for remote URLs)
- writes blobs into IndexedDB
- marks tasks done/failed with retry support

Server classroom media generator:
- downloads generated files
- stores them in classroom media folder
- builds serving URLs via classroom-media route
- replaces placeholder src values in slide elements

### 6) Why this is a strong reusable pattern
- generation and runtime are decoupled via placeholder IDs
- the same scene schema works before and after media readiness
- supports graceful degradation: if media fails, classroom still exists
- makes local edit mode fast via IndexedDB while still supporting persistent server artifacts

### 7) Files inspected for this update
- app/api/generate/tts/route.ts
- app/api/generate/video/route.ts
- lib/server/classroom-media-generation.ts
- lib/media/video-providers.ts
- lib/media/media-orchestrator.ts
- lib/hooks/use-scene-generator.ts

## Streaming Update 4 - Orchestration Runtime and Reusable Blueprint

### 1) What ties everything together at runtime
The real backbone is not only generation. It is action execution.

OpenMAIC turns model output into a typed action timeline, then executes that timeline through:
- PlaybackEngine (mode/state transitions)
- ActionEngine (actual side effects: speech/video/whiteboard/effects)

This is the main architectural reason the product feels coherent instead of "a bunch of AI calls".

### 2) Scene generation coherence mechanism
Scene action generation endpoint passes previous speech text into subsequent scene requests. This gives continuity between scenes and avoids every scene sounding isolated.

Design lesson:
- carry lightweight narrative memory between units
- do not rely on giant full-history prompts for every call

### 3) Multi-agent orchestration model
Director graph behavior:
- single-agent mode uses code logic only (no LLM decision overhead)
- multi-agent mode uses director prompt and decision parser to pick next speaker
- action permissions are role/scene filtered (for example slide-only actions removed on non-slide scenes)

This is cost-efficient and safer than letting any agent call any action in any scene type.

### 4) Streaming robustness pattern
Outlines endpoint and stateless structured parser show a mature streaming strategy:
- incrementally parse partial JSON arrays
- support retries when stream parse fails
- emit heartbeat for SSE stability
- provide fallback behavior if output is malformed

This directly improves reliability under real model variability.

### 5) Media serving/security pattern
OpenMAIC does three important things right:
- proxy route blocks SSRF and disallows redirects
- classroom media route validates paths and streams files (no whole-file memory load)
- strict subpath allow-list (media/audio only)

These are production hardening details many AI demos skip.

### 6) Practical upgrade roadmap for your own project
If your system feels naive today, this is the highest-impact adoption order:

1. Introduce typed action schema as the single runtime contract.
2. Split generation into 3 deterministic stages: outline, content, actions.
3. Move long generation tasks to async submit/poll jobs.
4. Add placeholder-based media pipeline (generate later, replace references).
5. Add TTS split-and-attach step for speech actions.
6. Add robust streaming parser with retry and partial recovery.
7. Add PlaybackEngine state machine (idle/playing/paused/live).
8. Add scene-type action permission filtering to reduce bad tool calls.

### 7) Missing feature clarification: slice-video
After source inspection, no dedicated video slicing pipeline exists. Video segmentation is done at planning level (many per-scene clips), not by cutting one generated video into parts.

If you want true slice-video in your project, add a post-processing stage:
- generate long clip
- cut clip by timeline spec
- emit multiple play_video actions bound to resulting clip URLs

### 8) Files inspected for this update
- app/api/generate/scene-actions/route.ts
- app/api/generate/scene-outlines-stream/route.ts
- app/api/transcription/route.ts
- app/api/proxy-media/route.ts
- app/api/classroom-media/[classroomId]/[...path]/route.ts
- lib/orchestration/director-graph.ts
- lib/orchestration/stateless-generate.ts
- lib/orchestration/tool-schemas.ts
- lib/playback/engine.ts
- lib/action/engine.ts

## Streaming Update 5 - Prompt Control and Failure-Resilient Generation

### 1) Prompt architecture that scales
OpenMAIC uses file-based prompts plus snippet composition, not giant inline strings spread everywhere.

Pattern:
- prompt templates per task (outlines, slide content, actions, etc.)
- reusable snippet fragments inserted with snippet syntax
- runtime variable interpolation per request
- prompt cache to reduce file IO and stabilize behavior

Why this matters:
- easy prompt iteration without touching execution logic
- safer to A/B prompt variants per pipeline stage
- better team collaboration (prompt engineering and backend dev are separable)

### 2) Structured output strategy
They aggressively enforce structured JSON arrays for action/text streams, then parse in a defensive way.

Resilience stack includes:
- strip markdown fences
- parse JSON directly if possible
- repair malformed JSON with repair library
- partial-json fallback for incomplete streams
- final fallback to plain text so user still sees output

This is one of the strongest practical ideas to reuse if your AI output is fragile.

### 3) Action safety and determinism
After parsing, actions are filtered by:
- scene type constraints
- allowed action whitelist
- semantic ordering rules (for example discussion position)

This means model creativity is allowed, but execution remains bounded by runtime rules.

### 4) Scene assembly contract
Scene builder unifies all scene types into one runtime shape, and media placeholders are globally uniquified.

Key insight:
- uniqueness of media element IDs is treated as a product-level integrity problem, not just a coding detail
- this prevents cross-class contamination in cached media stores

### 5) PBL implementation style
The PBL feature uses tool-calling as an internal design loop:
- mode controller (project info, agents, issueboard)
- explicit tools to mutate shared project config
- stop condition by step count
- post-processing pass after agentic generation

This is a useful pattern for complex generated artifacts beyond slides.

### 6) Blueprint to apply to your project next
If your project is still naive, the best near-term implementation path is:

1. Add prompt templates on filesystem with interpolation and snippet includes.
2. Standardize output schema (action/text array) and parse with fallback chain.
3. Add action whitelist + scene-type filters before execution.
4. Build a single scene assembly contract for every content type.
5. Add placeholder-ID uniqueness and replacement layer for media assets.
6. Move advanced features (like PBL) to tool-driven stateful generators.

### 7) Files inspected for this update
- lib/generation/prompts/index.ts
- lib/generation/prompts/loader.ts
- lib/generation/json-repair.ts
- lib/generation/action-parser.ts
- lib/generation/scene-builder.ts
- lib/generation/pipeline-runner.ts
- lib/generation/interactive-post-processor.ts
- lib/pbl/generate-pbl.ts

## Streaming Update 6 - How to Add Real Slice-Video Generation

### 1) Gap analysis
Current OpenMAIC flow generates per-scene videos directly, but does not cut long videos into timeline clips.

To support true slice-video, introduce a post-processing stage between media generation and placeholder replacement.

### 2) Proposed new stage in pipeline
Current:
- outlines -> scenes -> media generation -> placeholder replacement -> TTS -> persist

Extended:
- outlines -> scenes -> media generation -> video slicing stage -> placeholder replacement -> TTS -> persist

### 3) Data model extension
Add a clip plan schema (generated or rule-based):
- sourceVideoId
- clipId
- startSeconds
- endSeconds
- purposeTag (intro, demonstration, recap)
- targetSceneId or targetActionId

Then map each clip to a distinct media placeholder ID.

### 4) Execution mechanics
1. Generate source video (same provider path as today).
2. Run slice worker (ffmpeg/moviepy equivalent) to create clip files.
3. Store clips in classroom media directory.
4. Replace slide/video placeholders with clip URLs.
5. Expand play_video actions so each clip is an explicit runtime action.

### 5) Why this aligns with OpenMAIC design
- keeps generation stage model-facing
- keeps slicing deterministic and infra-facing
- preserves the action-driven playback contract
- reuses existing media serving route and storage layout

### 6) Failure strategy for slice stage
- if slicing fails: keep original full video URL as fallback
- mark job progress message as degraded mode
- continue classroom generation (do not hard fail entire job)

This matches OpenMAIC’s graceful degradation philosophy in media/TTS phases.

### 7) Minimal rollout plan
1. Version 1: static clip windows (for example first 3s + middle 3s + last 3s).
2. Version 2: prompt-generated clip plan from scene intent.
3. Version 3: adaptive clips based on action timeline and speech duration.

### 8) Product-level benefits
- better pacing control in lessons
- easier remix/export of reusable micro-clips
- lower cognitive load for learners compared to one long generated video
- enables future autoplay transitions synchronized with narration

## Streaming Update 7 - End-to-End Sequence Diagrams (Logic Level)

### 1) Classroom generation with async job + media + TTS
1. Client submits requirement to classroom generation endpoint.
2. Server creates job record (queued), returns jobId and poll URL.
3. Background runner marks job running and executes generation pipeline.
4. Pipeline creates outlines, then scenes, then optional media generation.
5. Media placeholders are replaced with served URLs.
6. Optional TTS generates per-speech audio and attaches URLs.
7. Classroom JSON + media/audio assets are persisted.
8. Job transitions to succeeded and client poll receives final classroom URL.

### 2) Interactive editing flow with frontend media orchestration
1. Outlines are streamed incrementally via SSE to UI.
2. Frontend starts media orchestrator in parallel for requested image/video assets.
3. Scene content and actions are generated per outline.
4. TTS is generated per speech action (client route), cached in IndexedDB.
5. Playback can start as soon as scene/action graph is ready, with media filling in as completed.

### 3) Runtime playback and live interruption
1. Playback engine enters playing mode and iterates actions.
2. Action engine executes speech, video, whiteboard, and effect actions.
3. Discussion trigger transitions to live mode when confirmed.
4. User interrupt can preempt playback, switch to live, and preserve resume cursor.
5. End discussion restores prior lecture position and playback can continue.

### 4) Voice loop (STT -> text reasoning -> TTS)
1. Frontend captures audio (MediaRecorder) with amplitude-based stop.
2. Audio is posted to STT endpoint (server Whisper fallback).
3. Transcript enters text-native tutoring/reasoning path.
4. Assistant response is streamed to UI.
5. Optional TTS endpoint generates voice output for response playback.

## Streaming Update 8 - OpenMAIC Pattern Mapping to Graspd

### 1) Where graspd already has strong foundations
- Session-first architecture is in place with database-backed conversation history.
- RAG ask flow already uses rewrite -> retrieval -> prompt -> streamed answer.
- Voice pipeline already exists (TTS route and STT route with provider fallback).
- Frontend tutoring store already handles session restoration, streaming, and voice mode toggle.

### 2) OpenMAIC patterns you can map directly into graspd

Pattern A: staged generation contracts
- OpenMAIC uses outline -> content -> actions.
- Graspd current tutoring is mostly direct Q&A.
- Add a lesson generation mode that materializes staged artifacts in DB (outline, scenes, actions).

Pattern B: action timeline runtime
- OpenMAIC executes typed actions through a deterministic engine.
- Graspd can introduce action schema for tutoring responses (speech, hint reveal, whiteboard step, quiz prompt) and execute with a small runtime.

Pattern C: placeholder-based media lifecycle
- OpenMAIC decouples generation from media readiness using placeholder IDs.
- Graspd can adopt this for quickfire/tutoring rich responses where images/audio/video may complete asynchronously.

Pattern D: robust structured parsing
- OpenMAIC parser chain handles malformed model output safely.
- Graspd can apply the same approach for any future structured response mode (especially generated lessons or interactive steps).

Pattern E: async job model for heavy generation
- OpenMAIC submit/poll jobs avoid long request fragility.
- Graspd should use similar job runner for lesson-plan generation and future rich-classroom builds.

### 3) Concrete module-to-module mapping

OpenMAIC generation orchestration -> Graspd target module
- outline/content/actions pipeline -> backend features lesson-plan or new classroom feature module

OpenMAIC classroom job store/runner -> Graspd target module
- async generation job lifecycle -> backend feature-level job table + poll endpoint

OpenMAIC media orchestrator + placeholder replacement -> Graspd target module
- media generation state + replacement -> frontend tutoring store + backend media endpoints

OpenMAIC action/playback engine -> Graspd target module
- deterministic execution of generated steps -> frontend tutoring runtime layer around chat/voice/quiz interactions

OpenMAIC prompt template system -> Graspd target module
- file-based prompt management -> backend prompt pack for RAG rewrite, Socratic response modes, and generated lesson steps

### 4) Graspd-specific opportunities (high ROI)
1. Add structured response mode for RAG answers:
Return action-text arrays, not only plain text, for richer tutoring interactions.
2. Add background generation jobs for lesson-plan and quickfire bundles:
Allow generation of full learning packets with polling + progress.
3. Add adaptive TTS chunking and speech action IDs:
Persist reusable audio artifacts and reduce repeated synthesis.
4. Add lightweight playback state machine in tutoring UI:
Support pause/resume/interrupt behavior for mixed voice + visual guidance.

## Streaming Update 9 - 30-Day Implementation Plan (Practical)

### Week 1 - Contracts and safety
1. Define typed action schema for tutoring runtime (minimum: speech, ask_question, show_hint, start_quiz).
2. Add parser hardening layer (JSON parse -> repair -> partial fallback -> safe degrade).
3. Add prompt template files for new structured tutoring mode.

### Week 2 - Runtime and voice integration
1. Implement minimal frontend action runtime executor in tutoring feature.
2. Attach existing TTS/STT loop to action runtime.
3. Add interrupt-safe playback controls in store (stop/pause/resume semantics).

### Week 3 - Async generation and media placeholders
1. Add job submit/poll endpoints for heavy lesson generation.
2. Add placeholder ID strategy for generated media assets.
3. Add media replacement stage after generation completion.

### Week 4 - Slice-video beta and quality gates
1. Implement deterministic clip slicing stage (fixed windows first).
2. Emit multiple play_video actions from clip plan.
3. Add integration tests for job lifecycle, parser resilience, and media replacement fallback behavior.

### Success criteria after 30 days
- tutoring responses can run as deterministic action sequences
- voice loop supports interrupt-safe learning flow
- heavy generation paths are async and track progress
- media/video integration degrades gracefully on provider failures

### Files inspected for graspd mapping in this update
- backend/src/index.ts
- backend/src/features/rag/rag.controller.ts
- backend/src/features/session/session.service.ts
- backend/src/features/voice/voice.controller.ts
- backend/src/features/voice/tts.service.ts
- backend/src/features/voice/stt.service.ts
- frontend/src/features/rag/api/rag-stream.ts
- frontend/src/features/tutoring/store/tutoring-store.ts
- frontend/src/features/tutoring/hooks/use-tts-playback.ts
- frontend/src/features/tutoring/hooks/use-speech-recognition.ts
- frontend/src/lib/session-api.ts

## Streaming Update 10 - Read-First Index (Highest Signal Files)

### 1) If you want to understand OpenMAIC end-to-end in 90 minutes
1. app/api/generate/scene-outlines-stream/route.ts
2. app/api/generate/scene-content/route.ts
3. app/api/generate/scene-actions/route.ts
4. lib/server/classroom-generation.ts
5. lib/server/classroom-media-generation.ts
6. lib/playback/engine.ts
7. lib/action/engine.ts

### 2) If you only care about voice + video + runtime
1. app/api/generate/tts/route.ts
2. app/api/generate/video/route.ts
3. lib/audio/tts-providers.ts
4. lib/audio/asr-providers.ts
5. lib/media/video-providers.ts
6. lib/media/media-orchestrator.ts
7. app/api/classroom-media/[classroomId]/[...path]/route.ts

### 3) If you care about multi-agent orchestration only
1. lib/orchestration/director-graph.ts
2. lib/orchestration/stateless-generate.ts
3. lib/orchestration/director-prompt.ts
4. lib/orchestration/tool-schemas.ts
5. lib/orchestration/registry/store.ts

### 4) If you are implementing in graspd first
1. backend/src/features/rag/rag.controller.ts
2. backend/src/features/voice/tts.service.ts
3. backend/src/features/voice/stt.service.ts
4. frontend/src/features/tutoring/store/tutoring-store.ts
5. frontend/src/features/rag/api/rag-stream.ts
6. frontend/src/features/tutoring/hooks/use-tts-playback.ts
7. frontend/src/features/tutoring/hooks/use-speech-recognition.ts

## Streaming Update 11 - Non-Negotiable Flexibility Rule

Product rule to carry forward:
- Tutoring must support both:
	- Direct Ask & Solve (instant Q&A/problem solving)
	- Guided Lesson Generation (structured generated flow)

Why this matters:
- Not all students want a generated lesson every time.
- Many sessions are short problem-solving interactions.
- Forcing generation first increases friction and drop-off.

Recommended default:
- Default mode = Ask & Solve.
- Guided Lesson is an explicit opt-in mode.

Operational implications:
- Ask & Solve should work with minimal selection (subject/topic optional but encouraged).
- Guided Lesson should enforce stronger context selection (topic required, subtopic optional).
- Both modes should share the same RAG quality and voice loop primitives.
