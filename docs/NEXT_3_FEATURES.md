# Graspd — Next 3 Features to Build

### From where we are now to an actual learning ecosystem

**Date:** March 11, 2026  
**Current state:** Auth works. Tutoring page exists but feels like a ChatGPT clone. Dashboard is a placeholder. Quickfire is a placeholder. No concept anchoring, no notes, no study plans, no voice.

---

## The 3 Features (In Build Order)

| #     | Feature                                | Why It's Next                                                                                                                                                         |
| ----- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1** | **Upgrade the Tutoring Page**          | This is the only interactive feature. It must stop feeling like ChatGPT and start feeling like a learning environment.                                                |
| **2** | **Build the Dashboard**                | Currently a placeholder. Students need a home base — the first thing they see after login. Dashboard also provides the motivation to build session history + anchors. |
| **3** | **Add Voice Input/Output to Tutoring** | The single biggest "wow factor" feature. Transforms the text-chat tutor into something that feels like sitting with a teacher.                                        |

---

## Feature 1: Upgrade the Tutoring Page

### The Problem

The current tutoring page is a three-column layout:

- **Left sidebar**: Subject list + topic tree (works well)
- **Center**: ChatPanel — messages + input bar (functionally correct but feels like ChatGPT)
- **Right sidebar**: `LearningPathSidebar` with static demo data — mastery ring + linear step list (completely non-functional)

**What makes it feel like ChatGPT:**

1. Plain message bubbles with no interactivity beyond text
2. No visual distinction between a generic chat and a learning session
3. No session context visible (strand context, objectives, values, PCIs)
4. No way to take notes on any message
5. No exit probe / session summary
6. Right sidebar is fake demo data
7. No way to give or receive feedback on the AI's response (thumbs up/down, "I don't understand", "explain differently")
8. Input bar is just a text input — no thinking tools

### What "Not ChatGPT" Looks Like

The tutoring page should feel like a **learning workbench**, not a chat window. Here are the specific changes:

---

### 1A. Replace Right Sidebar with Session Context Panel

**Kill**: `LearningPathSidebar` (mastery ring + demo stepper)  
**Replace with**: `SessionContextPanel` — a living panel that shows information relevant to the current session.

**SessionContextPanel contents (when a substrand is selected):**

```
┌──────────────────────────────────────┐
│ 📚 Session Context                   │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ Strand: Numbers                  │ │
│ │ Sub-strand: Fractions            │ │
│ │ Bloom's: Applying               │ │
│ └──────────────────────────────────┘ │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ 🎯 Learning Objectives           │ │
│ │                                  │ │
│ │ • Compare and order fractions    │ │
│ │   with different denominators    │ │
│ │ • Apply fractions to real-life   │ │
│ │   situations                     │ │
│ └──────────────────────────────────┘ │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ 💚 Values                        │ │
│ │ Responsibility, Sharing          │ │
│ │                                  │ │
│ │ 🌍 PCIs (Contemporary Issues)    │ │
│ │ Financial literacy               │ │
│ └──────────────────────────────────┘ │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ 📝 Session Notes (0)             │ │
│ │                                  │ │
│ │ [+ Add a note]                   │ │
│ └──────────────────────────────────┘ │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ ⏱️ Session                       │ │
│ │ Started: 14:32 · Duration: 12m   │ │
│ │ Messages: 6                      │ │
│ │                                  │ │
│ │ [End Session & Summarize]        │ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

**Data source:** The strand context is already available via `GET /api/rag/strand-context?grade=7&subject=mathematics&strand=Numbers`. This endpoint returns competencies, suggested learning experiences, values, PCIs, key inquiry questions, and rubric. Wire it up.

**When no substrand is selected (subject-level session):**
Show a simplified version — just the subject overview, session timer, and notes.

**Implementation:**

```
New files:
  frontend/src/features/tutoring/components/session-context-panel.tsx

New hook:
  frontend/src/features/tutoring/hooks/use-strand-context.ts
    → calls GET /api/rag/strand-context when activeStrandLabel changes
    → returns { competencies, values, pcis, rubric, isLoading }

Delete:
  frontend/src/features/tutoring/components/learning-path-sidebar.tsx
  frontend/src/features/tutoring/data.ts (remove DEMO_LEARNING_PATH, DEMO_MASTERY)

Update:
  frontend/src/features/tutoring/index.tsx → swap sidebar component, remove demo imports
```

---

### 1B. Add Per-Message Action Bar

Each AI message should have a subtle action bar below it. Not visible by default — appears on hover.

```
┌──────────────────────────────────────────────────┐
│ 🤖 "Think about it this way. If you have 3       │
│     chapatis and cut each into 4 pieces..."      │
│                                                  │
│  ┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈  │
│  [📝 Note] [🔊 Read aloud] [😕 I don't get it]  │
│  [👍] [👎] [🔄 Explain differently]              │
└──────────────────────────────────────────────────┘
```

**Actions:**

| Button                     | What It Does                                                                                                                      | Backend Needed?                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **📝 Note**                | Opens inline note editor pre-tagged with session + message index. Note saved to DB.                                               | YES — `POST /api/notes`                                 |
| **🔊 Read aloud**          | Uses browser `SpeechSynthesis` to read the message content. Free, no backend.                                                     | NO                                                      |
| **😕 I don't get it**      | Sends a follow-up: "I didn't understand that explanation. Can you try explaining it differently, maybe with a different example?" | NO (sends message)                                      |
| **👍 / 👎**                | Saves feedback on the AI response. Useful for quality tracking.                                                                   | YES — `POST /api/sessions/:id/messages/:msgId/feedback` |
| **🔄 Explain differently** | Sends: "Can you explain this concept in a completely different way?"                                                              | NO (sends message)                                      |

**Implementation:**

```
New files:
  frontend/src/features/tutoring/components/message-actions.tsx
    → hover-revealed bar under each AI message
    → handles Read aloud via window.speechSynthesis
    → handles shortcut messages via parent onSend callback

Update:
  frontend/src/features/tutoring/components/chat-message.tsx
    → wrap AI messages with <MessageActions> below content
    → add onSend, onNote, onFeedback props
```

---

### 1C. Upgrade Chat Input from Text Input to Textarea + Tool Row

The current input is a single `<input type="text">` — fine for chatting, bad for explaining your thinking.

**Current:**

```
[IntentChip] [text input________________] [📎] [Send/Mic]
```

**New design — stacked:**

```
┌────────────────────────────────────────────────────┐
│ ┌────────────────────────────────────────────────┐ │
│ │                                                │ │
│ │  [textarea — auto-resizing, up to 6 lines]     │ │
│ │                                                │ │
│ └────────────────────────────────────────────────┘ │
│                                                    │
│ [tutoring] [📎 Attach]  [Σ Math]      [Send] [🎤] │
│                                                    │
│  ↳ intent    ↳ file     ↳ toggles                  │
│    chip       upload      LaTeX input               │
└────────────────────────────────────────────────────┘
```

**Changes:**

1. Replace `<input>` with `<textarea>` that auto-resizes (1 to 6 rows)
2. Add a **Math input toggle** — when active, a simple LaTeX helper appears (fraction templates, exponents, square root) so students can type math without knowing LaTeX syntax
3. The toolbar row sits below the textarea
4. On mobile: textarea + simplified toolbar

**Implementation:**

```
Update:
  frontend/src/features/tutoring/components/chat-input.tsx
    → replace <input> with auto-resizing <textarea>
    → add bottom toolbar row
    → keep floating pill positioning
    → ensure Enter sends, Shift+Enter adds newline
```

---

### 1D. Session Summary / Exit Probe

When a student ends a session (via the "End Session" button in the context panel), the AI generates a brief summary.

**Flow:**

1. Student clicks "End Session & Summarize"
2. Frontend calls `PATCH /api/sessions/:id` to mark `endedAt`
3. Frontend sends a special system message: "Summarize what we discussed in this session. What did the student understand well? What should they revisit?"
4. AI generates a summary (streamed as usual)
5. Summary is displayed in a special card format (not a regular message bubble)
6. The summary anchor point is saved to DB for future dashboard display

**Summary card design:**

```
┌──────────────────────────────────────────────────┐
│ 📋 Session Summary — Fractions                   │
│                                                  │
│ ✅ What you demonstrated:                        │
│   • Adding fractions with same denominator       │
│   • Finding LCM for unlike fractions             │
│                                                  │
│ 🔄 Worth revisiting:                             │
│   • Multiplying fractions (why the result is     │
│     smaller)                                     │
│                                                  │
│ 💡 Key moment:                                   │
│   "You explained equivalent fractions using the  │
│    market portions example"                      │
│                                                  │
│ [📝 Save as Note] [🔙 Back to Dashboard]        │
└──────────────────────────────────────────────────┘
```

**Implementation:**

```
Backend:
  No new endpoint — reuse POST /api/rag/ask with a special summary prompt
  The prompt instructs the AI to analyze the conversation and produce a structured summary

Frontend:
  New component: frontend/src/features/tutoring/components/session-summary.tsx
  Update tutoring-store.ts: add endSession() action
  The summary card renders differently from regular messages (distinct styling)
```

---

### 1E. Active Strand Context Indicator in Chat

When a substrand is active, show a small contextual banner at the top of the chat area (inside the message thread, not the header).

```
┌──────────────────────────────────────────────────┐
│ 🔢 Numbers → Fractions · Bloom's: Applying       │
│ Key question: "How can fractions help us share    │
│ things fairly?"                                   │
├──────────────────────────────────────────────────┤
│                                                  │
│ [messages below...]                              │
```

This gives the student (and the AI) a visible reference for what they're working on. It's a subtle but important shift from "generic chat" to "focused learning session."

**Implementation:**

```
New component:
  frontend/src/features/tutoring/components/strand-context-banner.tsx
    → thin, sticky banner with strand info + key inquiry question

Update:
  chat-panel.tsx → render banner above message thread when strandContext is available
```

---

### 1F. Summary of All Tutoring Upgrades

| Change                 | File(s)                                                                                        | Effort | Impact                                                        |
| ---------------------- | ---------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------- |
| Replace right sidebar  | New: `session-context-panel.tsx`, `use-strand-context.ts`. Delete: `learning-path-sidebar.tsx` | Medium | HIGH — removes fake data, shows real curriculum context       |
| Per-message action bar | New: `message-actions.tsx`. Update: `chat-message.tsx`                                         | Small  | HIGH — transforms passive reading into interactive engagement |
| Upgrade chat input     | Update: `chat-input.tsx`                                                                       | Small  | MEDIUM — better for longer answers, math input                |
| Session summary        | New: `session-summary.tsx`. Update: `tutoring-store.ts`                                        | Medium | HIGH — creates anchor points, gives closure to sessions       |
| Strand context banner  | New: `strand-context-banner.tsx`. Update: `chat-panel.tsx`                                     | Small  | MEDIUM — visible learning objective keeps sessions focused    |

**Build order within Feature 1:**

1. Replace right sidebar (most impactful, removes tech debt)
2. Per-message action bar (quick win, big UX upgrade)
3. Upgrade chat input (textarea + toolbar)
4. Strand context banner (small effort, clear value)
5. Session summary (requires more thought on prompt engineering)

---

## Feature 2: Build the Dashboard

### The Problem

`/dashboard` currently renders `DesignSystemShowcase` — a temp component for design tokens. Students currently land on `/sessionConfig` after auth. There's no home base, no session history, no visibility into past learning.

### What the Dashboard Must Be

The dashboard is the **nervous center** of Graspd. It's the first screen after login, the place you return to between sessions, and the surface that makes the "whole system" feeling real.

**Current routing:** `/` → `/sessionConfig` (returning user)  
**New routing:** `/` → `/dashboard` (returning user)

### Dashboard Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│  [TopBar: "Graspd" logo]                          [🔔] [Avatar ▾] │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Good afternoon, Wanjiku                                            │
│                                                                     │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │  ◉ Continue where you left off                               │  │
│  │                                                               │  │
│  │  Deep Dive · Fractions · Mathematics · 2 hours ago            │  │
│  │  "You were working on adding fractions with different         │  │
│  │   denominators..."                                            │  │
│  │                                                  [Resume ▸]   │  │
│  └───────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐  │
│  │ 🔢 Math     │ │ 🧪 Science  │ │ 📖 English  │ │ 📝 Kiswahili│  │
│  │             │ │             │ │             │ │             │  │
│  │ 3 sessions  │ │ 1 session   │ │ 0 sessions  │ │ 0 sessions  │  │
│  │ Last: 2h ago│ │ Last: 3d ago│ │ Not started │ │ Not started │  │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘  │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐  │
│  │ 🌍 Soc.Stud │ │ 🌱 Agri     │ │ 🎨 Creative │ │ 🔧 PreTech  │  │
│  │             │ │             │ │             │ │             │  │
│  │ 0 sessions  │ │ 0 sessions  │ │ 0 sessions  │ │ 0 sessions  │  │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘  │
│                                                                     │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │  Recent Sessions                                              │  │
│  │                                                               │  │
│  │  ● Mar 11 · Math · Fractions · Deep Dive · 12 min           │  │
│  │  ● Mar 10 · Science · Food Chains · Deep Dive · 8 min       │  │
│  │  ● Mar 9 · Math · Whole Numbers · Deep Dive · 15 min        │  │
│  │                                                               │  │
│  │                               [View all sessions ▸]           │  │
│  └───────────────────────────────────────────────────────────────┘  │
│                                                                     │
│                    [ ✦ Start New Session ]                           │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### Dashboard Components

#### 2A. Continue Card

Shows the most recent non-ended session. One-tap to resume.

```
Data: GET /api/sessions?limit=1&sort=recent&ended=false
Display: mode, subject, substrand, time-ago, last AI message snippet
Action: Navigate to /tutoring?sessionId=X&subject=Y
```

**Implementation:**

```
New file: frontend/src/features/dashboard/components/continue-card.tsx
New hook: frontend/src/features/dashboard/hooks/use-recent-session.ts
  → calls GET /api/sessions with limit=1
```

#### 2B. Subject Grid

A 2×4 grid (or 2×5 with CRE) of subject cards, each showing:

- Subject icon + name
- Number of sessions for this subject
- "Last active: X ago" or "Not started"
- Click → navigate to `/sessionConfig` with subject pre-selected (or directly to `/tutoring?subject=X`)

Each card has the subject's signature glow color as a subtle accent.

```
Data: GET /api/sessions/summary (new endpoint)
  Returns: [{ subject, sessionCount, lastSessionAt }]

Implementation:
  New backend endpoint: GET /api/sessions/summary
    → SELECT subject, COUNT(*) as count, MAX(created_at) as last
       FROM student_sessions WHERE user_id = $1 GROUP BY subject

  New frontend:
    frontend/src/features/dashboard/components/subject-grid.tsx
    frontend/src/features/dashboard/hooks/use-subject-summary.ts
```

#### 2C. Recent Sessions List

Shows the last 5 sessions with:

- Date, subject, substrand, mode, duration
- Click → resume or review

```
Data: GET /api/sessions?limit=5&sort=recent
Already exists — just needs a frontend component.

New file: frontend/src/features/dashboard/components/recent-sessions.tsx
```

#### 2D. Start New Session Button

Big, prominent button at the bottom → navigates to `/sessionConfig`.

#### 2E. Greeting Header

"Good morning/afternoon/evening, {firstName}" with current date.

```
Data: useUserStore for firstName, computed time-of-day
No API call needed.
```

### Dashboard Implementation Plan

```
Backend:
  New endpoint: GET /api/sessions/summary
    → grouped session counts + last active per subject
    → add to backend/src/features/session/session.routes.ts

Frontend file structure:
  frontend/src/features/dashboard/
    index.tsx                          (DashboardPage)
    components/
      greeting-header.tsx              (time-based greeting + name)
      continue-card.tsx                (resume last session)
      subject-grid.tsx                 (9 subject cards)
      recent-sessions.tsx              (last 5 sessions list)
    hooks/
      use-recent-session.ts            (fetch latest open session)
      use-subject-summary.ts           (fetch session counts per subject)
      use-session-history.ts           (fetch recent sessions list)

Route update:
  frontend/src/routes/dashboard/index.tsx → render new DashboardPage
  frontend/src/routes/index.tsx → redirect returning users to /dashboard instead of /sessionConfig
```

### Dashboard Build Order

1. Create backend `/api/sessions/summary` endpoint
2. Build `greeting-header.tsx` (no API, instant)
3. Build `subject-grid.tsx` + `use-subject-summary.ts`
4. Build `continue-card.tsx` + `use-recent-session.ts`
5. Build `recent-sessions.tsx` + `use-session-history.ts`
6. Compose `DashboardPage` from all components
7. Update root route redirect: `/` → `/dashboard`

---

## Feature 3: Voice Input/Output in Tutoring

### The Problem

The tutoring page has a mic button in the input bar — but it does nothing. This is the single biggest "wow factor" differentiator. Building it transforms the experience from "typing at a chatbot" to "talking with a tutor."

### Architecture (Generation 1 — STT → LLM → TTS)

```
Student presses mic → Browser Web Speech API (free, native)
  → Transcript appears in chat input as typed text
  → Student reviews and sends (or auto-sends after silence)
  → RAG pipeline processes as usual (text in, text out)
  → AI response text → Browser SpeechSynthesis API (free, native)
  → Student hears the tutor's response
```

This is the MVP voice pipeline. No external APIs, no cost, no latency from network calls. The trade-off is robotic TTS quality — but functional and free.

### 3A. Voice Input (Speech-to-Text)

**How it works:**

1. Student taps/holds the mic button
2. `SpeechRecognition` API starts listening
3. Live transcript appears in the textarea (interim results update as student speaks)
4. On silence (configurable timeout, default 2s) or on button release:
   - Final transcript is set as textarea value
   - Student can review and send, OR
   - Auto-send mode: automatically sends after 1.5s pause (configurable)

**Browser support:** Chrome, Edge, Safari (with webkit prefix). Firefox uses a different API — provide fallback message.

**UI states:**

```
Idle:          [🎤] (mic icon, primary bg)
Press to talk: [🎤] (mic icon, pulsing red glow + recording indicator)
Listening:     [🎤] ◉ (red dot + audio wave animation)
                     Live transcript appears in textarea
Processing:    [⏳] (brief, while final transcript is computed)
```

**Implementation:**

```
New file:
  frontend/src/features/tutoring/hooks/use-speech-recognition.ts

    interface UseSpeechRecognitionReturn {
      isListening: boolean;
      isSupported: boolean;
      transcript: string;        // live interim transcript
      finalTranscript: string;   // final after silence
      startListening: () => void;
      stopListening: () => void;
      error: string | null;
    }

    Internally:
      - Creates SpeechRecognition instance (webkitSpeechRecognition fallback)
      - Sets lang='en-KE' for Kenyan English
      - Sets continuous=true, interimResults=true
      - onresult: updates transcript state with interim + final results
      - onerror: handles 'no-speech', 'audio-capture', 'not-allowed'
      - onend: if was listening, auto-restart (continuous mode)

Update:
  frontend/src/features/tutoring/components/chat-input.tsx
    - Import useSpeechRecognition hook
    - Mic button onClick → toggles listening
    - When isListening: show pulsing animation, update textarea with transcript
    - On finalTranscript: populate textarea value
    - Optionally auto-send after pause
```

### 3B. Voice Output (Text-to-Speech)

**How it works:**

1. AI message arrives (streaming completes)
2. If voice mode is enabled, automatically speak the AI response
3. Uses `SpeechSynthesis` API (free, browser-native)
4. Voice selection: prefer a voice with 'en' lang, deeper pitch, moderate rate

**Settings:**

- Auto-read: toggle (off by default — student enables in settings or session)
- Read rate: 0.8 - 1.2 (default 1.0)
- Voice: dropdown of available system voices

**Per-message read aloud (from message action bar):**

- Clicking 🔊 on any AI message speaks just that message
- While speaking: show audio wave animation on the message, highlight words being spoken
- Stop button appears while speaking

**Implementation:**

```
New file:
  frontend/src/features/tutoring/hooks/use-speech-synthesis.ts

    interface UseSpeechSynthesisReturn {
      isSpeaking: boolean;
      isSupported: boolean;
      speak: (text: string) => void;
      stop: () => void;
      voices: SpeechSynthesisVoice[];
      selectedVoice: SpeechSynthesisVoice | null;
      setVoice: (voice: SpeechSynthesisVoice) => void;
      rate: number;
      setRate: (rate: number) => void;
    }

    Internally:
      - Creates SpeechSynthesisUtterance
      - Strips markdown formatting before speaking (no reading "asterisk asterisk bold text")
      - Sets rate, pitch, voice from state
      - Handles onend, onerror, onpause

Update:
  frontend/src/features/tutoring/components/chat-message.tsx
    - Add "Read aloud" button to message actions
    - When speaking: show audio wave indicator on the message

  frontend/src/features/tutoring/components/chat-panel.tsx
    - Optional: auto-speak new AI messages when voice mode is enabled
```

### 3C. Voice Mode Toggle

A prominent toggle in the tutoring page that switches between text mode and voice mode.

```
Text mode (default):
  - Standard textarea input
  - No auto-speaking
  - Message actions include "Read aloud" per message

Voice mode:
  - Mic button becomes the primary input (large, centered)
  - Textarea shrinks to secondary
  - AI responses auto-speak on completion
  - Visual: audio wave animation replaces typing indicator
  - Optional: press-and-hold to talk (walkie-talkie style)
```

**UI for voice mode:**

```
┌──────────────────────────────────────────────────┐
│                                                  │
│  [AI speaking — audio wave animation]            │
│  🔊 ▓▓▓▒▒▓▓▓▒▒▓▓▓▒▒▓▓▓▒▒▓▓▓                    │
│                                                  │
│  "Think about it this way, Wanjiku..."           │
│                                                  │
│──────────────────────────────────────────────────│
│                                                  │
│            ┌──────────────────┐                   │
│            │                  │                   │
│            │   🎤 Hold to     │                   │
│            │   speak          │                   │
│            │                  │                   │
│            └──────────────────┘                   │
│                                                  │
│  [Switch to text mode]                           │
└──────────────────────────────────────────────────┘
```

**Implementation:**

```
New component:
  frontend/src/features/tutoring/components/voice-input-panel.tsx
    - Large mic button with press-to-talk
    - Live transcript display
    - Audio wave animations
    - Toggle between voice and text mode

Update:
  frontend/src/features/tutoring/index.tsx
    - Add voiceMode state to tutoring store
    - Conditionally render voice panel vs chat input
    - Add voice mode toggle button in TopBar or session context panel

  frontend/src/features/tutoring/store/tutoring-store.ts
    - Add: voiceMode: boolean, toggleVoiceMode()
```

### 3D. Markdown Stripping for TTS

The AI returns markdown with `**bold**`, `*italic*`, `$LaTeX$`, headers, lists, code blocks. `SpeechSynthesis` will read all formatting characters literally ("asterisk asterisk bold text asterisk asterisk"). Need a strip function:

````typescript
// lib/strip-markdown-for-tts.ts

export function stripMarkdownForTTS(markdown: string): string {
  return (
    markdown
      // Remove LaTeX blocks
      .replace(/\$\$[\s\S]*?\$\$/g, 'mathematical expression')
      .replace(/\$[^$]+\$/g, 'mathematical expression')
      // Remove code blocks
      .replace(/```[\s\S]*?```/g, 'code example')
      .replace(/`[^`]+`/g, (match) => match.slice(1, -1))
      // Remove markdown formatting
      .replace(/\*\*([^*]+)\*\*/g, '$1') // bold
      .replace(/\*([^*]+)\*/g, '$1') // italic
      .replace(/#{1,6}\s+/g, '') // headers
      .replace(/^\s*[-*+]\s+/gm, '') // list markers
      .replace(/^\s*\d+\.\s+/gm, '') // numbered lists
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // links
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, 'image: $1') // images
      .replace(/\n{3,}/g, '\n\n') // excessive newlines
      .trim()
  );
}
````

### 3E. Voice Feature Build Order

1. **`use-speech-recognition.ts` hook** — standalone, testable (20 min)
2. **Wire mic button in `chat-input.tsx`** — connect hook, show live transcript (30 min)
3. **`use-speech-synthesis.ts` hook** — standalone, testable (20 min)
4. **`strip-markdown-for-tts.ts` utility** (10 min)
5. **Per-message "Read aloud" action** in `message-actions.tsx` (15 min)
6. **Voice mode toggle** — `voice-input-panel.tsx` + store update (45 min)
7. **Auto-speak mode** — speak new AI messages when voice mode active (15 min)

**Total estimated effort:** ~2.5 hours for a working voice MVP with no external API costs.

---

## Summary: Build Sequence Across All 3 Features

```
Week 1: Tutoring Upgrades
  Day 1-2: Replace LearningPathSidebar with SessionContextPanel
           Wire use-strand-context hook
  Day 3:   Add per-message action bar (hover actions)
           Upgrade chat-input to textarea
  Day 4:   Build strand context banner
           Session summary / end session flow
  Day 5:   Polish, test, fix edge cases

Week 2: Dashboard
  Day 1:   Backend GET /api/sessions/summary
           GreetingHeader + SubjectGrid components
  Day 2:   ContinueCard + RecentSessions components
           Compose DashboardPage
  Day 3:   Update root redirect (/ → /dashboard)
           Wire subject cards to session config
           Polish responsive design
  Day 4:   Test full flow: login → dashboard → session → tutoring → end → dashboard

Week 3: Voice
  Day 1:   Speech recognition hook + wire mic button
           Test on Chrome, Edge, Safari
  Day 2:   Speech synthesis hook + markdown stripping
           Per-message "Read aloud" action
  Day 3:   Voice mode toggle + voice input panel
           Auto-speak mode
  Day 4:   Polish, handle edge cases:
           - Browser doesn't support speech
           - Microphone permission denied
           - Speech recognition in noisy environment
           - Long AI responses (chunk into sentences for TTS)
```

### After These 3 Features

The app transforms from:

```
Auth → Session Config → ChatGPT-like text chat
```

To:

```
Auth → Dashboard (home base with session history + subject overview)
     → Session Config → Immersive tutoring workspace
                        (real curriculum context, message actions,
                         session summaries, notes, voice I/O)
     → Back to Dashboard (see your progress, continue sessions)
```

This is the foundation for everything else — concept anchoring, study plans, quickfire, and scenario engine all layer on top of these three features.

---

_Next features after these 3: Concept Anchoring System → Quickfire Mode → Study Plan Generator_
