# Graspd — EdTech Revolution Blueprint

### Deep Research: Finland, Singapore, Kenya CBC, Khan Academy/Khanmigo & What Graspd Must Become

**Date:** March 2026  
**Purpose:** A comprehensive guide to building an EdTech platform that isn't just another chatbot with RAG — but a whole learning ecosystem with a defensible moat, surreal UI, and guaranteed pedagogical results.

---

## Table of Contents

1. [What The Best Systems Actually Do (Research Synthesis)](#1-what-the-best-systems-actually-do)
2. [Why Most EdTech Fails — The Trap You Must Avoid](#2-why-most-edtech-fails)
3. [The Graspd Moat — 12 Differentiators That Make This Uncopiable](#3-the-graspd-moat)
4. [The Complete System Architecture — Not a Chatbot, a Learning OS](#4-the-complete-system-architecture)
5. [Feature Deep Dives — What to Build and How](#5-feature-deep-dives)
6. [The Surreal UI — Design Language That Feels Like the Future](#6-the-surreal-ui)
7. [Voice & Audio — The Missing Revolution](#7-voice--audio)
8. [Video Integration — How to Get Videos Without Creating Them](#8-video-integration)
9. [Practical Engagement — Build, Operate, Interact](#9-practical-engagement)
10. [Study Plans, Notes & Reminders — The System Brain](#10-study-plans-notes--reminders)
11. [Assessment That Isn't Grading — The CBC-Aligned Way](#11-assessment-that-isnt-grading)
12. [Technical Implementation Roadmap](#12-technical-implementation-roadmap)
13. [What Graspd Does That Nobody Else Does](#13-what-graspd-does-that-nobody-else-does)

---

## 1. What The Best Systems Actually Do

### Finland — The "Less Is More" Revolution

Finland consistently ranks in the top 5 globally on PISA assessments. Here's what they actually do differently, and what Graspd can steal:

| Finland Principle                           | What It Means                                                                                                         | How Graspd Implements It                                                                                                                                                                               |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **No standardized testing until age 16**    | Students are never ranked against each other. Assessment exists to help the student, not to sort them.                | Graspd has **zero leaderboards, zero comparative scores**. Assessment tells you what you understand, not where you rank.                                                                               |
| **Student agency**                          | Students choose what to explore. Teachers guide, not dictate. The student initiates.                                  | Students initiate all conversations. No auto-sent messages. Topic selection is optional — the AI can suggest, but the student decides.                                                                 |
| **Phenomenon-based learning**               | Since 2016, Finland mandates cross-subject projects where students study real-world phenomena, not isolated subjects. | **Scenario Engine**: Graspd presents real-world Kenyan scenarios (e.g., "A farmer in Nyeri wants to maximize maize yield with limited water") that naturally integrate math, science, and agriculture. |
| **Play before formal learning**             | Children learn through play until age 7. Even older students have minimal homework and lots of outdoor time.          | **Interactive simulations** over static Q&A. Students manipulate variables, build things, explore — not just answer questions.                                                                         |
| **Highly trained, autonomous teachers**     | All Finnish teachers have master's degrees. They are trusted professionals with full autonomy over methods.           | The AI tutor is built with world-class pedagogical training embedded in its system prompts. It doesn't follow a script — it adapts per student.                                                        |
| **Verbal assessment over numerical grades** | Early years use verbal descriptors, not numbers. Focus on growth, not measurement.                                    | Graspd uses **anchor notes** ("You explained energy transfer using the shamba ecosystem") not scores. Your progress is described, not numbered.                                                        |
| **Free school meals, materials, transport** | Remove all barriers to learning.                                                                                      | Graspd is designed to work on low-bandwidth connections. Content is cached. The system works even when the student can't afford data bundles.                                                          |

**Key Finland Insight for Graspd:** The magic isn't in the content — it's in making the student _feel safe to be wrong_. Finnish classrooms have no fear of failure. Graspd's Socratic method must feel like a conversation with a patient mentor, not an interrogation.

---

### Singapore — The "Mastery at Depth" Machine

Singapore ranks #1 globally in TIMSS (math and science). Their approach is the opposite of breadth — it's ruthless depth.

| Singapore Principle                        | What It Means                                                                                                                          | How Graspd Implements It                                                                                                                                                         |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Teach less, learn more**                 | The national curriculum covers fewer topics than most countries, but each topic is taught to a much deeper level.                      | Graspd's **Bloom's Taxonomy engine** ensures students don't just remember — they apply, analyze, evaluate, and create. A topic isn't "done" when you've read about it.           |
| **Concrete → Pictorial → Abstract (CPA)**  | Singapore Math's signature pedagogy. Every concept starts with physical objects, moves to pictures/diagrams, then to abstract symbols. | **Multi-modal content delivery**: Every concept has (1) a visual/interactive component, (2) a diagram or illustration, (3) the formal explanation. Never abstract-first.         |
| **Mastery-based progression**              | Students don't move forward until they genuinely understand the current concept. No social promotion.                                  | Graspd's **anchor system** prevents this — you can't skip forward without demonstrating understanding. The concept footprint shows what you truly grasp, not what you've seen.   |
| **Model drawing / bar models**             | Visual problem-solving strategy used across all grades. Students represent word problems as visual bar diagrams before solving.        | The AI tutor can **generate step-by-step visual breakdowns** of problems. For math, this means showing bar models, fraction diagrams, ratio tables — not just text explanations. |
| **Textbook quality is extreme**            | Singapore's textbooks (Primary Mathematics, etc.) are used in 60+ countries. Every example is carefully sequenced.                     | Graspd's content is CBC-curriculum-aligned with the same level of sequencing care. The RAG pipeline ensures content follows the strand → sub-strand hierarchy exactly.           |
| **Ability-based grouping (subject-level)** | Students can take different subjects at different difficulty levels. You might be in advanced math but standard English.               | Graspd's **per-subject Bloom's calibration** does this automatically. Your math sessions adapt to your demonstrated level independently of your English sessions.                |

**Key Singapore Insight for Graspd:** Singapore's success comes from _going deep on less_. Graspd should never rush a student through topics. The session should feel like excavation — digging deeper and deeper into one idea — not a tour bus racing through a syllabus.

---

### The Finland-Singapore Paradox: Structural Cohesiveness

The most important analytical observation from comparing these two systems is this: **Finland and Singapore have diametrically opposed philosophies — yet produce nearly identical outcomes.** Finland is decentralized, egalitarian, minimal-testing. Singapore is centralized, meritocratic, exam-heavy. They shouldn't both work. But they do.

The reason is that the _specific philosophy matters less than two things_:

1. **Structural cohesiveness** — every layer of the system (governance, curriculum, assessment, teacher training, classroom practice) is aligned and consistent.
2. **Quality of the pedagogical interaction** — both systems invest enormously in the quality of the person (or system) delivering instruction.

For Graspd, this means: don't get distracted debating progressive vs. traditional pedagogy. Focus maniacally on:

- **Consistency of execution**: every component (RAG pipeline, prompt engineering, UI, assessment model, study plans) must reinforce the same philosophy. No contradictions.
- **Quality of the AI interaction**: the AI tutor's pedagogical depth, empathy, and adaptability IS the product. Making it world-class is the single highest-leverage investment.

A platform that executes a mediocre philosophy consistently will outperform one that executes a brilliant philosophy inconsistently.

---

### Khan Academy / Khanmigo — What They Got Right and Wrong

Khan Academy (150M+ users) and Khanmigo (their GPT-4-powered AI tutor) are the current standard. Here's what they do well and where Graspd can leapfrog them:

**What Khan Academy / Khanmigo Does Right:**

- **Mastery learning**: Students must demonstrate 80%+ on a skill before moving forward
- **Socratic method in Khanmigo**: The AI doesn't give answers — it asks guiding questions
- **Video-first content**: Short, focused videos paired with practice exercises
- **Progress tracking per skill**: Granular tracking at the individual skill level
- **Free for teachers**: Khanmigo for Teachers is free (Microsoft partnership)
- **Writing Coach**: AI-assisted essay writing with feedback — not just chat

**Khanmigo's Advanced AI Tutoring Techniques (Graspd must adopt these):**

1. **Solution Path Mapping**: Before generating a response, the AI internally writes out ALL potential solution methodologies a student might use. This lets the AI follow the student's _specific_ reasoning path rather than forcing a predefined method. Graspd's system prompt must instruct the LLM to map possible approaches before responding.

2. **Algorithmic Calculation Offloading**: LLMs predict tokens, not compute math. They hallucinate arithmetic. The solution: detect mathematical operations, offload them to a deterministic backend calculator (e.g., `mathjs` or Python `sympy`), and return the precise result for the LLM to wrap in natural language. Graspd must implement this for STEM subjects.

3. **Visual & Symbolic Coaching**: The AI can interpret visual elements — diagrams, number lines, geometry, graphs — by converting them to textual representations. When a student draws or manipulates an interactive, the AI should receive the state as structured data and provide localized feedback ("I see you placed 3/4 before 1/2 on the number line — let's think about which is larger").

4. **Active Interaction over Passive Delivery**: The AI is strictly forbidden from giving direct answers. It catches specific mistakes in real-time and provides contextual hints — mimicking how an elite human tutor operates. The AI provides emotional encouragement dynamically as frustration is detected.

**What Khan Academy / Khanmigo Gets Wrong (Graspd's opportunity):**
| Khan Weakness | Why It Fails | Graspd's Answer |
|---|---|---|
| **Western-centric content** | Examples use American dollars, yards, cultural contexts that alienate Kenyan students | CBC-grounded, hyper-local Kenyan context enforced at the prompt level. Always ugali, matatu, shamba — never hot dogs and baseball. |
| **Multiple choice dominance** | Most practice is selecting A/B/C/D — this tests recognition, not understanding | Graspd uses **open-ended responses** evaluated by AI against rubrics. Students must construct answers, not select them. |
| **No voice interaction** | Everything is typed text. Students who struggle with writing are excluded. | **Voice-first tutoring**: Students can speak their answers. The AI responds with synthesized voice. Like sitting with a real tutor. |
| **No study plan generation** | Khan tells you what skill to practice next, but doesn't create a weekly study plan | Graspd generates **personalized weekly study plans** with specific sessions, review times, and rest days. |
| **No note-taking** | There's no built-in note system. Students need a separate app. | **Integrated smart notes**: Students can take notes during any session. AI can suggest notes based on key concepts discussed. |
| **Gamification = points and badges** | Khan's energy points and badge system feels like a game, not learning. It can incentivize gaming the system. | Graspd has **zero gamification**. No points, no badges, no streaks. Your reward is understanding. Your progress is shown through the concept constellation — glowing nodes of things you truly grasp. |
| **Khanmigo makes math errors** | WSJ (Feb 2024) found basic calculation errors. LLMs are unreliable at arithmetic. | Graspd's AI is grounded in **pre-verified CBC content** via RAG. The synthetic QA pairs have pre-generated ideal answers. The AI references these, not its own math "knowledge." |
| **No offline capability** | Requires constant internet connection | Graspd should support **offline-first study plans and cached content** for low-connectivity areas. |
| **No exam simulation** | Khan has SAT prep but no exam paper simulation | Graspd has **KNEC Mock Exam mode** — full exam papers, timed, submission-based, marked with rubric feedback. |

---

### Kenya CBC — What It's Trying to Do (and Where Graspd Accelerates It)

Kenya's Competency-Based Curriculum (CBC), introduced from 2017, is trying to shift from the old 8-4-4 system (8 years primary, 4 secondary, 4 university) to a system that values _what students can do_, not just what they can memorize. This is the exact same philosophy as Finland's system.

**CBC Core Principles:**

1. **Competency over content**: Students demonstrate abilities, not recall facts
2. **Values integration**: Every lesson embeds values like respect, responsibility, patriotism
3. **Community service learning**: Students engage with their communities as part of education
4. **Varied assessment**: Portfolio assessment, project-based evaluation, peer assessment — not just written exams
5. **Pathways after Grade 9**: Students choose between Arts & Sports, Social Sciences, or STEM — based on aptitude and interest, not just grades
6. **Pertinent and contemporary issues (PCIs)**: Every subject integrates real-world issues — health, environment, citizenship, financial literacy

**Where CBC Struggles (and Where Graspd Steps In):**

| CBC Problem                         | Why It Exists                                                                                                             | How Graspd Solves It                                                                                                                                                                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Teachers aren't trained for CBC** | Most teachers were trained under 8-4-4. They understand content delivery, not competency-based facilitation.              | The AI tutor IS the CBC-trained teacher. It's been prompt-engineered to use Socratic method, Bloom's taxonomy, and competency-based evaluation from day one.                                                                         |
| **No quality digital content**      | The government has curriculum frameworks, but quality interactive digital content doesn't exist at scale.                 | Graspd's ingestion pipeline turns CBC PDFs into chunked, embedded, QA-tagged content. This is the content layer CBC needs.                                                                                                           |
| **Parents don't understand CBC**    | Parents compare CBC to 8-4-4 and don't understand competency-based assessment.                                            | Graspd's dashboard shows **what the student understands** in plain language, not grades. Parents can see anchor notes like "She explained photosynthesis using the kale garden example" — this is more meaningful than "Score: 67%." |
| **Assessment is still exam-heavy**  | Despite CBC's intent, schools still rely heavily on written exams because teachers don't know how to assess competencies. | Graspd's **Concept Footprint** is the alternative — it tracks demonstrated understanding through conversation, not exam scores.                                                                                                      |
| **No personalization**              | CBC is supposed to be learner-centered, but with 60+ students per class, teachers can't personalize.                      | Every Graspd session is one-on-one with an AI tutor that adapts to _this specific student's_ understanding level, pace, and interests.                                                                                               |

---

### Other Successful Education Structures Worth Studying

**Montessori Method (Italy/Global):**

- Self-directed learning within a prepared environment
- Multi-age grouping (students teach each other)
- Long, uninterrupted work periods (no 40-minute bell schedule)
- **Graspd application**: Sessions have no time limit. The student decides when to stop. The "exit probe" is a gentle check, not a forced test.

**IB (International Baccalaureate):**

- Theory of Knowledge (TOK) — students learn _how_ they know things
- Extended Essay — deep research on a self-chosen topic
- CAS (Creativity, Activity, Service) — mandatory extracurricular engagement
- **Graspd application**: The AI occasionally asks metacognitive questions: "How do you know that's true?" "What evidence would change your mind?" This builds critical thinking, not just subject knowledge.

**Reggio Emilia (Italy):**

- Documentation as learning — the process of learning is documented and displayed
- The environment is the "third teacher" — the learning space matters
- Hundred Languages of Children — children express understanding in many ways
- **Graspd application**: The **Concept Constellation** visualization IS documentation. The student can see their learning journey visually. The UI/environment IS the third teacher.

**Kumon (Japan):**

- Daily practice, small incremental difficulty increases
- Self-paced with instructor guidance
- Focus on computational fluency before conceptual understanding
- **Graspd application**: The **Quickfire mode** provides this daily practice element. Short, focused, progressively harder. But unlike Kumon, Graspd ensures conceptual understanding accompanies practice.

**Constructionism (Seymour Papert / MIT):**

- Students learn most effectively by constructing tangible, meaningful artifacts — not passively receiving information
- The computer is not a delivery mechanism but a "machine that brings back a natural character to learning"
- "Microworlds": interactive sandboxes where students design, manipulate variables, and see consequences
- Making mistakes, troubleshooting, reflecting, and iterating are _celebrated_ parts of the learning journey
- **Graspd application**: The **Scenario Engine** and **Interactive Exercises** ARE digital microworlds. Building a circuit, planning a shamba budget, manipulating fraction bars — these are constructionist artifacts. Students learn by _building_, not by _reading_. This is the theoretical foundation for why Graspd's interactives are not optional features — they are THE pedagogy.

---

## 2. Why Most EdTech Fails

Most EdTech products fail because they digitize the wrong thing. Here's the pattern:

| EdTech Anti-Pattern           | Why It Fails                                                                                                                                   | Graspd Must Avoid                                                                                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Digitized textbook**        | Putting a PDF on a screen doesn't change how students learn. It just changes where they read.                                                  | Content must be interactive, conversational, and adaptive. Never just text on screen.                                                                   |
| **Video + quiz**              | Watching a video and answering MCQs tests short-term recall, not understanding. Students game the system by rewatching and memorizing answers. | Open-ended evaluation. No multiple choice. Students construct understanding, not select it.                                                             |
| **Engagement = gamification** | Points, badges, streaks, and leaderboards incentivize daily logins, not learning. Students "study" to maintain streaks, not to understand.     | Zero gamification. The reward is understanding. The visualization shows genuine comprehension, not activity.                                            |
| **One-size-fits-all content** | Same video, same pace, same examples for every student. This is just a less charismatic version of a lecturer in a 500-person hall.            | Every interaction is personalized. The AI adapts explanation style, difficulty, examples, and pacing to each student's demonstrated level.              |
| **Assessment = grading**      | Traditional grading sorts students into ranks. It doesn't help them learn. "You got a C" tells you nothing about what to improve.              | Graspd tells you exactly what you understand and what you don't. It tells you which concept needs revisiting. It gives you a path forward, not a label. |
| **Teacher replacement**       | Products that try to replace teachers fail because students need human connection.                                                             | Graspd is transparent that it's an AI. But it's an AI that cares — it adapts, remembers, and follows up. It supplements teachers, not replaces them.    |

---

## 3. The Graspd Moat — 12 Differentiators

A **moat** is what makes your product uncopiable. Here are the 12 things that make Graspd defensible:

### Moat 1: CBC Curriculum Lock-In

Graspd is built around Kenya's CBC structure. Every strand, sub-strand, and learning outcome is embedded in the system. Competitors would need to build this from scratch.

### Moat 2: Hyper-Local Kenyan Context

Every AI interaction uses Kenyan examples — ugali, matatu, shamba, M-Pesa, Lake Victoria. This isn't a feature toggle. It's baked into the system prompts. A Western competitor can't just translate their content and compete.

### Moat 3: Concept Anchoring (Not Progress Tracking)

Nobody else tracks "demonstrated understanding" as timestamped, contextualized anchors. This is a fundamentally different progress model that compounds over time — the more a student uses Graspd, the richer their concept constellation becomes.

### Moat 4: Anti-Cramming Architecture

The Socratic method, exit probes, spaced revisit suggestions, and Bloom's-driven difficulty are all structural anti-cramming measures. Graspd literally makes it harder to memorize and easier to understand. This is a philosophical position most EdTech companies are afraid to take.

### Moat 5: Voice-First Tutoring

Students can speak to Graspd and hear responses. This is transformative for:

- Students who are stronger verbally than in writing
- Younger students (Grade 4–6) who type slowly
- Students studying while doing chores (walking, cooking)
- Accessibility for students with writing difficulties

### Moat 6: Integrated Study System

Notes, study plans, reminders, sessions, and review — all in one place. No switching between five apps. This is the "whole system" feeling you described.

### Moat 7: The Concept Constellation

A visual force-directed graph where nodes are concepts, brightness represents recency, size represents depth of understanding, and connections show relationships. No other EdTech platform has anything like this. It's beautiful, informative, and uniquely Graspd.

### Moat 8: KNEC Mock Exam Simulation

Full, timed, KNEC-pattern exam papers generated fresh each time. No other platform simulates Kenyan national exams with AI-generated, curriculum-aligned questions and rubric-based marking.

### Moat 9: Offline-First Study Plans

Study plans and cached content work without internet. In Kenya, where data is expensive and connectivity is inconsistent, this is critical.

### Moat 10: Parent Dashboard (Coming)

Parents can see what their child understands in plain language — not grades, not percentages, but narrative anchor descriptions. "Today, Wanjiku explained how fractions work using the market-day example."

### Moat 11: Teacher Dashboard (Coming)

Teachers can see the concept footprint of every student. They can identify which students need help on which concepts. They can assign specific sub-strand sessions. This makes Graspd a classroom tool, not just a home tool.

### Moat 12: Data Flywheel & Community Co-Creation

Every interaction makes the system smarter for that student. Spaced revisit timing improves. Study plan accuracy improves. The AI's understanding of the student's strengths and weaknesses deepens. This creates a **proprietary data flywheel**: high-fidelity behavioral and cognitive data (interaction latency, preferred learning modalities, common misconception pathways) feeds directly back into the system, creating localized domain expertise that generic foundation models cannot replicate.

Additionally, enabling **community co-creation** — students, educators, and institutions sharing custom scenarios, spatial note boards, and project workflows — embeds social proof and identity into the system. When users build their personal knowledge bases and connections within Graspd, switching costs become astronomical.

### Blue Ocean Strategy — The Four Actions Framework

Graspd's strategic positioning follows a **Blue Ocean Strategy** — rendering competition irrelevant by creating entirely new value, not fighting for existing market share:

| Action        | What Graspd Does                                                                                                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ELIMINATE** | Anxiety-inducing summative grading. Static 2D grid interfaces. Passive one-way video. Multiple-choice testing. Leaderboards and comparative rankings.                                         |
| **REDUCE**    | Administrative cognitive burden (autonomous scheduling, curriculum mapping). Manual study planning. Teacher dependency for personalization.                                                   |
| **RAISE**     | Quality of AI interaction (Socratic, emotionally aware, multi-modal). Formative feedback loops. Personalization depth. Low-bandwidth accessibility.                                           |
| **CREATE**    | Spatial knowledge canvases. Multi-agent predictive planning. Concept constellation. Voice-first tutoring. Constructionist digital microworlds. KNEC exam simulation. CBC-native intelligence. |

---

## 4. The Complete System Architecture — Not a Chatbot, a Learning OS

Graspd isn't a chatbot with RAG. It's a **Learning Operating System**. Here's the full architecture:

```
┌─────────────────────────────────────────────────────────────────────┐
│                     GRASPD LEARNING OS                              │
│                                                                     │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │Dashboard │ │Tutoring  │ │Quickfire │ │Mock Exam │ │Study     │ │
│  │          │ │(Deep     │ │(Drill)   │ │(KNEC     │ │Planner   │ │
│  │          │ │ Dive)    │ │          │ │ Sim)     │ │          │ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
│                                                                     │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │Smart     │ │Concept   │ │Voice     │ │Video     │ │Scenario  │ │
│  │Notes     │ │Constel-  │ │Tutor     │ │Library   │ │Engine    │ │
│  │          │ │lation    │ │          │ │          │ │          │ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────────┐ │
│  │                    INTELLIGENCE LAYER                           │ │
│  │  CBC RAG Engine ← → Concept Anchoring ← → Spaced Revisit      │ │
│  │  Bloom's Calibration ← → Study Plan AI ← → Voice Synthesis    │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────────┐ │
│  │                    DATA LAYER                                   │ │
│  │  Student Profiles │ Sessions │ Anchors │ Notes │ Study Plans   │ │
│  │  Curriculum Content │ QA Pairs │ Attempt History │ Voice Cache │ │
│  └─────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 5. Feature Deep Dives — What to Build and How

### Feature 1: Smart Notes System

**What:** Students can take notes during any session. Notes are linked to the session, topic, and specific conversation point.

**Why:** Finnish education research shows that students who document their learning in their own words retain concepts 3× longer than those who don't. The Reggio Emilia approach treats documentation AS learning.

**How it works:**

```
┌─────────────────────────────────────────────┐
│ 📝 Notes — Fractions                        │
│                                              │
│ [Session: Deep Dive · Fractions · March 8]   │
│                                              │
│ Key Concept:                                 │
│ A fraction represents parts of a whole.      │
│ Like cutting a chapati into 4 equal pieces   │
│ — each piece is 1/4.                         │
│                                              │
│ What I Learned:                              │
│ You can add fractions only when the           │
│ denominator is the same. To make them the    │
│ same, find the LCM.                          │
│                                              │
│ My Question:                                 │
│ Why does multiplying fractions make them      │
│ smaller? That feels backwards.               │
│                                              │
│ [AI Suggestion: Add a note about             │
│  equivalent fractions — you discussed this   │
│  at 14:32]                                   │
│                                              │
│ 🏷️ Tags: fractions, LCM, chapati-example    │
│                                              │
│ [Save] [Add Diagram] [Voice Note 🎤]        │
└─────────────────────────────────────────────┘
```

**Database additions:**

```
student_notes table:
  id            uuid PK
  student_id    uuid FK
  session_id    uuid FK → student_sessions (nullable — notes can be standalone)
  subject       subject_enum
  sub_strand    text nullable
  title         text
  content       text (markdown)
  tags          text[] (array)
  is_ai_suggested boolean
  source_message_index  int nullable (which chat message triggered this note)
  created_at    timestamp
  updated_at    timestamp
```

**Implementation priority:** HIGH — This is a foundational "whole system" feature.

---

### Feature 2: Study Plan Generator

**What:** AI-generated weekly study plans based on the student's concept footprint, spaced revisit schedule, and upcoming exam dates.

**Why:** Singapore's approach emphasizes structured study. Finland emphasizes student agency. The study plan bridges both — the AI suggests structure, the student chooses whether to follow it.

**How it works:**

```
┌─────────────────────────────────────────────┐
│ 📅 Your Study Plan — Week of March 10        │
│                                              │
│ Monday                                       │
│  09:00  Mathematics — Ratio Problems         │
│         ↳ Spaced revisit (last anchor: 6d)   │
│         ↳ Suggested: 20-min Deep Dive        │
│  15:00  Integrated Science — Food Chains     │
│         ↳ Continue where you left off        │
│                                              │
│ Tuesday                                      │
│  09:00  English — Reading Comprehension      │
│         ↳ New topic                          │
│  15:00  Kiswahili — Ufahamu                  │
│         ↳ Quickfire: 10 questions            │
│                                              │
│ Wednesday                                    │
│  🌿 Rest Day — Review notes only             │
│                                              │
│ Thursday                                     │
│  09:00  Mathematics — Algebra Basics         │
│         ↳ New topic (follows Ratios)         │
│  15:00  Social Studies — Government          │
│         ↳ Scenario: County budget exercise   │
│                                              │
│ Friday                                       │
│  09:00  Quickfire Mix — All subjects         │
│         ↳ 30 questions from the week         │
│  15:00  Free Exploration                     │
│         ↳ Pick any topic                     │
│                                              │
│ [Accept Plan] [Modify] [Regenerate]          │
└─────────────────────────────────────────────┘
```

**Study Plan Generation Logic:**

1. Scan concept footprint → identify gaps (sub-strands with no anchors)
2. Scan spaced revisit schedule → identify concepts due for review
3. Consider student's past session durations → estimate realistic daily capacity
4. Distribute subjects evenly across the week
5. Include mandatory rest days (Finland principle: less is more)
6. Mix modes: Deep Dive for new concepts, Quickfire for review, Scenarios for application
7. Allow student to adjust times, swap subjects, or reject entire days

**Database additions:**

```
study_plans table:
  id            uuid PK
  student_id    uuid FK
  week_start    date
  plan_data     jsonb  (structured weekly plan)
  is_accepted   boolean default false
  created_at    timestamp

study_plan_items table:
  id            uuid PK
  plan_id       uuid FK → study_plans
  day           int (0-6, Monday=0)
  time_slot     text ('morning', 'afternoon', 'evening')
  mode          enum ('deep_dive', 'quickfire', 'scenario', 'review', 'rest')
  subject       subject_enum nullable
  sub_strand    text nullable
  reason        text  ('spaced_revisit', 'new_topic', 'continue', 'mix_review')
  duration_min  int
  completed     boolean default false
  session_id    uuid FK nullable (linked after completion)
```

---

### Feature 3: Reminders & Notifications

**What:** Push notifications and in-app reminders aligned to the study plan.

**Why:** The study plan is useless if the student forgets about it. Spaced revisit only works if the student actually revisits.

**Implementation:**

- Browser Push Notifications (via Service Worker + Push API)
- In-app notification center
- Study plan reminders: "Time for your Math session — Ratio Problems (spaced revisit)"
- Gentle nudges: "You haven't visited Graspd in 3 days. Your Food Chains understanding might be fading."
- NOT nagging: maximum 2 notifications per day. Respect the student's time.
- Configurable: students choose notification times and frequency

---

### Feature 4: Scenario Engine (Phenomenon-Based Learning)

**What:** Cross-subject, real-world Kenyan scenarios that integrate multiple skills.

**Why:** This is Finland's phenomenon-based learning applied to Kenya. It's also CBC's mandate for "pertinent and contemporary issues." This is what makes Graspd fundamentally different from every Q&A chatbot.

**Example Scenarios:**

**Scenario: "Mama Wanjiku's Shamba"**

> Mama Wanjiku has a 2-acre shamba in Murang'a. She wants to plant maize and beans. Maize takes 3 months to harvest and needs specific spacing. Beans fix nitrogen in the soil. She has KES 15,000 to invest and expects to sell at Kangemi market.

**Skills integrated:**

- Mathematics: Area calculation, spacing, budgeting, profit margin
- Agriculture: Crop rotation, nitrogen fixation, soil science
- Business Studies: Cost analysis, market pricing, risk assessment
- Science: Photosynthesis, nutrient cycles, water requirements

**How it works in the UI:**

```
┌─────────────────────────────────────────────┐
│ 🌍 Scenario: Mama Wanjiku's Shamba           │
│                                              │
│ [Illustration: A shamba with labeled zones]  │
│                                              │
│ Mama Wanjiku has 2 acres in Murang'a.        │
│ She wants to maximize profit from maize      │
│ and beans this season...                     │
│                                              │
│ ┌─────────────────────────────────────────┐  │
│ │ Challenge 1: Land Division              │  │
│ │ If maize needs 75cm between rows and    │  │
│ │ 25cm between plants, how many maize     │  │
│ │ plants can fit on 1 acre?               │  │
│ │                                         │  │
│ │ [Interactive: Drag to arrange rows]     │  │
│ │ [Calculator tool available]             │  │
│ │ [Hint: 1 acre = 4,047 m²]              │  │
│ └─────────────────────────────────────────┘  │
│                                              │
│ 💬 Talk to your tutor about this challenge   │
│ 📝 Make a note                               │
│ ➡️ Next challenge                            │
└─────────────────────────────────────────────┘
```

**Implementation approach:**

- Scenarios are pre-authored and stored in a `scenarios` table
- Each scenario has multiple challenges, each tagged with subjects and sub-strands
- The AI tutor is context-aware within a scenario — it knows which challenge the student is on
- Student responses are evaluated against the scenario's rubric
- Completing a scenario creates anchors across multiple subjects simultaneously

---

### Feature 5: Interactive Exercises (Not Just Text)

**What:** Draggable elements, sliders, drawing tools, interactive graphs, and manipulable objects.

**Why:** Singapore's CPA (Concrete-Pictorial-Abstract) approach requires visual/interactive representation before abstract symbol manipulation. Reading text and typing answers is not enough.

**Types of interactive exercises:**

| Exercise Type           | Subjects            | Implementation                                                   |
| ----------------------- | ------------------- | ---------------------------------------------------------------- |
| **Fraction bars**       | Mathematics         | Drag to split bars into equal parts, shade portions              |
| **Number line**         | Mathematics         | Place numbers, fractions, decimals on a draggable line           |
| **Bar model builder**   | Mathematics         | Build Singapore-style bar models for word problems               |
| **Circuit builder**     | Science             | Connect components to build circuits, see bulb brightness change |
| **Food chain composer** | Science             | Drag organisms into chain order — see energy flow arrows appear  |
| **Map label**           | Social Studies      | Drag labels onto a map of Kenya — counties, lakes, mountains     |
| **Sentence reorder**    | English/Kiswahili   | Drag words/phrases into correct sentence order                   |
| **Budget planner**      | Math/Business       | Allocate KES to categories, see pie chart update in real time    |
| **Timeline builder**    | History             | Place events on a timeline, see cause-effect connections         |
| **Plant anatomy**       | Science/Agriculture | Label parts of a plant by dragging labels to the right spot      |

**Technical approach:**

- Use a React component library for interactives (e.g., `@dnd-kit/core` for drag-and-drop, `recharts` for graphs)
- Each interactive has a schema defining its configuration and correct state
- The AI can reference the interactive's current state in its responses: "I see you placed the producer at the wrong position — a producer makes its own food. Which organism does that?"
- Interactives are embedded within chat conversations and scenarios

---

## 6. The Surreal UI — Design Language That Feels Like the Future

### Design Philosophy

The UI should feel like **an environment, not an app**. When a student opens Graspd, they should feel they've entered a space designed for _them_ — calm, focused, powerful, and slightly magical.

**Design inspirations:**

- Linear (clean, purposeful, every element has a reason)
- Vercel (dark mode, glass morphism, gradient strokes)
- Raycast (speed, keyboard-first, minimal chrome)
- Apple Music spatial audio visualizations (the concept constellation)
- Studio Ghibli environmental design (warm, inviting, safe)

### Core Design Tokens

```css
/* Colors */
--bg-primary: #0a0a0f; /* near-black */
--bg-secondary: #111118; /* dark surface */
--bg-card: rgba(255, 255, 255, 0.03); /* frosted glass */
--border-glass: rgba(255, 255, 255, 0.06); /* subtle borders */
--text-primary: #f0f0f5; /* warm white */
--text-secondary: #8888a0; /* muted */
--accent-indigo: #6366f1; /* primary accent */
--accent-coral: #f97066; /* warm accent */
--accent-emerald: #34d399; /* nature/success */
--accent-amber: #f59e0b; /* attention */

/* Subject colors (each subject has a signature glow) */
--math-glow: #6366f1; /* indigo */
--science-glow: #34d399; /* emerald */
--english-glow: #f59e0b; /* amber */
--kiswahili-glow: #f97066; /* coral */
--social-glow: #8b5cf6; /* purple */
--agriculture-glow: #22c55e; /* green */
--creative-glow: #ec4899; /* pink */
--pretech-glow: #06b6d4; /* cyan */
--cre-glow: #d4a574; /* warm sand */

/* Effects */
--glass-blur: 12px;
--glow-strength: 0 0 40px rgba(99, 102, 241, 0.15);
--card-shadow: 0 4px 32px rgba(0, 0, 0, 0.4);

/* Typography */
--font-heading: 'Plus Jakarta Sans', sans-serif;
--font-body: 'Inter', sans-serif;
--font-mono: 'JetBrains Mono', monospace;
```

### Key UI Patterns

**1. Mesh Gradient Background**
The background isn't static. A subtle, slowly-moving mesh gradient creates the feeling of a living environment. The gradient colors shift based on the subject being studied — indigo swells when doing math, emerald blooms during science.

**2. Glassmorphism — Use Sparingly**
Glass effects are beautiful but must be used with restraint. Heavy glassmorphism reduces text readability and accessibility across the complex spatial canvas. Use glass for **secondary layers only** — tooltips, floating panels, overlays — not primary content surfaces. Primary cards should use solid dark backgrounds with subtle borders. This balances aesthetics with hours-long study readability.

**3. Hyperreality + Distilled Nature Aesthetics**
The visual language combines two trends:

- **Hyperreality**: Highly detailed, almost dreamlike 3D elements — glowing concept nodes, dimensional subject icons, exaggerated depth effects that stimulate the mind
- **Distilled Nature**: Soft curves, organic typography, earthy grounded color palettes for foundational UI. This prevents cognitive overload during long sessions.
  The result: a UI that feels magical but never exhausting. Like studying in a beautiful library that happens to be slightly enchanted.

**4. Glow Accents**
Interactive elements glow. Hover states emit a soft subject-colored light. Concept constellation nodes pulse gently. This creates a sense of a living, responsive environment.

**5. Spatial Transitions**
Page transitions aren't cuts or fades. Elements **slide, expand, and morph** from one view to the next. The dashboard cards expand INTO the tutoring page. The concept constellation zooms into a sub-strand when clicked. Motion creates spatial continuity.

**6. Spatial Canvas & Non-Linear Navigation**
Human cognition is associative and spatial, not linear. Inspired by tools like **Scrintal, Heptabase, and Tana**, Graspd should evolve beyond paginated layouts:

- **Node-and-Canvas Structuring**: Concepts, notes, and media are represented as nodes that can be connected via bi-directional links, creating visual maps of knowledge relationships
- **Dual-Perspective Navigation**: Simultaneously offer a "bird's-eye view" for macro orientation across the curriculum and a "first-person view" for granular interaction with specific content
- **Floating Contextual Windows**: Movable, floating panels let students watch a video, read content, and chat with the tutor simultaneously — no context-switching between screens

This spatial model evolves over time. V1 uses traditional routing. V2 introduces floating panels. V3 moves toward full canvas.

**7. Minimal Chrome**
No visible navigation bar. No hamburger menu. Navigation is spatial (click on subject cards → enter subject space) and gestural (swipe, keyboard shortcuts). The UI disappears — only the content and conversation remain.

**8. Typography Hierarchy**
Headings are large, bold, and slightly tracked (letter-spacing: 0.01em). Body text is comfortable and readable. The AI's responses use a slightly different font weight to distinguish from student input. Math expressions use proper KaTeX rendering.

### Dashboard Vision

```
┌──────────────────────────────────────────────────────────────────┐
│                                                                  │
│  Good afternoon, Wanjiku                                March 10 │
│  ─────────────────────────────── ∙ ────────────────────────────── │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  ◉ Continue where you left off                              │ │
│  │                                                              │ │
│  │  Deep Dive · Fractions · Mathematics · 2 days ago            │ │
│  │  "You were working on adding fractions with different        │ │
│  │   denominators using the chapati example."                   │ │
│  │                                                              │ │
│  │                                         [ Resume ▸ ]         │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐                    │
│  │ ◈ Math │ │ ◈ Sci  │ │ ◈ Eng  │ │ ◈ Kisw │                    │
│  │        │ │        │ │        │ │        │                    │
│  │  ∙∙◉∙  │ │ ∙◉∙   │ │  ∙∙    │ │ ◉∙∙   │                    │
│  │ ∙◉∙∙◉  │ │∙∙◉∙∙  │ │ ∙◉∙∙  │ │∙∙◉∙   │                    │
│  │  ∙∙∙   │ │ ∙∙∙   │ │  ∙    │ │ ∙∙    │                    │
│  │        │ │        │ │        │ │        │                    │
│  └────────┘ └────────┘ └────────┘ └────────┘                    │
│  Concept dots — not bars, not percentages                        │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  Understanding Anchors                                      │ │
│  │                                                              │ │
│  │  ● Thu · Math · "Explained equivalent fractions using       │ │
│  │          market portions"                                    │ │
│  │  ● Tue · Science · "Described food chains in the            │ │
│  │          Mau Forest ecosystem"                               │ │
│  │  ● Mon · English · "Used descriptive adjectives to          │ │
│  │          write about Nairobi market"                         │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  📅 Study Plan — This Week                                  │ │
│  │  Today: Math (Ratios) · Science (Ecosystems)                │ │
│  │  Tomorrow: English · Kiswahili Quickfire                    │ │
│  │                                    [ View Full Plan ▸ ]      │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  💡 Graspd suggests: revisit Ratio Problems — your last     │ │
│  │  anchor was 6 days ago.             [ Start Session ▸ ]      │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                  │
│                    [ ✦ Start New Session ]                        │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

---

## 7. Voice & Audio — The Missing Revolution

This is the single biggest opportunity in EdTech right now. Most platforms are text-only. But learning has always been conversational — voice-based. Here's how to implement it:

### Voice Tutoring Architecture — Two Generations

**Generation 1: STT → LLM → TTS Pipeline (MVP — build now)**

```
Student speaks → Browser Web Speech API (free, native)
  → Transcribed text sent to RAG endpoint
  → AI response generated (text)
  → Text-to-Speech converts to audio
  → Student hears the tutor's voice
```

This is functional but has noticeable latency (~1-3 seconds), loses vocal emotion, and feels like talking to a bot. Good enough for v1.

**Generation 2: Full-Duplex Speech-to-Speech / STS (target — 2026)**

```
Student speaks → STS model processes speech directly (no text intermediary)
  → AI responds with natural speech in < 200ms
  → Full-duplex: AI can interject, agree, or pause alongside the student
```

Advanced open-weight models like **Qwen3-Omni** (Alibaba) now process multimodal inputs directly without intermediate text translation, achieving end-to-end latencies under **200 milliseconds** — the biological threshold for natural human conversational turn-taking. This makes voice tutoring feel like a real conversation, not a turn-based chat.

STS models can detect **vocal inflections, pauses, and signs of cognitive frustration**, adjusting pedagogical tone and pacing dynamically. A student who pauses mid-sentence gets patient silence. A student who sounds frustrated gets gentler scaffolding. This emotional awareness is impossible with the STT→LLM→TTS pipeline.

**Spatial Audio (Future Enhancement):**
Map the tutor's voice to specific visual elements on screen. If the student is examining a cell diagram, the tutor's voice emanates from the organelle being discussed. This creates subconscious spatial connection between instruction and visual artifacts, reducing cognitive load.

### Implementation Options (Generation 1 — MVP)

**Speech-to-Text (Student → Text):**

- **Web Speech API** (free, browser-native, works offline on Chrome/Edge)
- Fallback: Whisper API via OpenAI ($0.006/minute — very cheap)
- Support both: microphone button in chat input; long-press to speak

**Text-to-Speech (AI → Voice):**

- **Option A: ElevenLabs** — Most natural-sounding voices. Can clone a specific "tutor" voice. ~$5/month for 30k characters. Supports Swahili accent.
- **Option B: Google Cloud TTS** — High quality, supports Swahili. ~$4 per 1M characters.
- **Option C: Browser SpeechSynthesis API** — Free, but robotic quality. Good for MVP.
- **Recommendation:** Start with Browser SpeechSynthesis for MVP, upgrade to ElevenLabs for production.

### Voice UI Design

```
┌─────────────────────────────────────────────┐
│                                              │
│  [AI tutor speaking — audio wave animation]  │
│                                              │
│  🔊 ▓▓▓▒▒▓▓▓▒▒▓▓▓▒▒▓▓▓▒▒▓▓▓                │
│                                              │
│  "Think about it this way, Wanjiku. If you   │
│   have three chapatis and you cut each one    │
│   into four equal pieces, how many pieces     │
│   do you have in total?"                     │
│                                              │
│  [Pause] [Replay] [Read Text]                │
│                                              │
│  ┌─────────────────────────────────────────┐ │
│  │ 🎤 Hold to speak your answer...          │ │
│  │    or type below                         │ │
│  └─────────────────────────────────────────┘ │
│                                              │
│  [Type your answer here...           📤 ]    │
└─────────────────────────────────────────────┘
```

### Voice Tutor Personality

The voice should be:

- **Warm, not clinical** — like a favorite uncle/aunt who happens to be great at math
- **Patient** — never rushes. Long pauses are okay.
- **Encouraging** — "That's great thinking! Let's take it one step further..."
- **Kenyan-accented English** — the voice should sound like someone from Nairobi, not from Silicon Valley
- Optionally **Kiswahili-capable** — for Kiswahili subject, the tutor speaks in Kiswahili

---

## 8. Video Integration — How to Get Videos Without Creating Them

Creating original video content is expensive and time-consuming. Here's how Graspd can have video content without a production studio:

### The ICAP Framework — No Passive Video

The ICAP framework (Interactive > Constructive > Active > Passive) dictates that video must be redesigned to prompt continuous engagement:

- **Passive**: Student watches — worst retention
- **Active**: Student takes notes while watching — moderate retention
- **Constructive**: Student explains back what they watched — good retention
- **Interactive**: Student makes choices, answers embedded questions, alters the flow — best retention

Graspd must never serve a video without wrapping it in interactive context. Every video should:

1. Pause at key moments with embedded comprehension questions
2. Track which segments students rewatch (signals confusion → feed to knowledge graph)
3. End with a reflection prompt: "Explain what you just watched in your own words"
4. Connect to the current session — the AI references the video content in subsequent dialogue

### Strategy 1: YouTube Embed Curation (Free, Immediate)

Curate the best existing CBC-aligned YouTube videos and embed them within Graspd sessions.

**Sources of Kenyan CBC content on YouTube:**

- **Kenya Institute of Curriculum Development (KICD)** — official CBC content
- **Elimu TV** — Kenyan educational content
- **Individual Kenyan teachers** — many create excellent CBC content
- **Khan Academy** — for universal math/science concepts (not culturally specific)

**Implementation:**

- `curated_videos` table: `id, subject, sub_strand, grade, youtube_id, title, duration, source, quality_rating`
- During a tutoring session, the AI can suggest: "Would you like to watch a 4-minute video explaining this concept?"
- Video appears in an embedded player within the chat panel
- After the video, the AI asks a reflection question: "In the video, they explained **\_**. Can you explain it back to me in your own words?"

### Strategy 2: AI-Generated Explainer Audio + Visual Slides

Instead of full video, generate:

- AI voice narration (see Section 7)
- Accompanying slides/diagrams generated programmatically
- This provides a video-like experience without video production

```
┌─────────────────────────────────────────────┐
│                                              │
│  📺 Mini-Lesson: Adding Fractions            │
│                                              │
│  ┌─────────────────────────────────────────┐ │
│  │                                         │ │
│  │   [Animated diagram showing fraction    │ │
│  │    bars being split and matched]        │ │
│  │                                         │ │
│  │   🔊 "If I have one-third of a chapati  │ │
│  │   and someone gives me one-quarter..."  │ │
│  │                                         │ │
│  └─────────────────────────────────────────┘ │
│  ▶ ━━━━━━━━━━━━━━━━○──── 2:14 / 4:30        │
│                                              │
│  [Previous] [Pause] [Next]                   │
│  📝 Take a note  💬 Ask about this          │
└─────────────────────────────────────────────┘
```

### Strategy 3: Community Video Contributions (Future)

Allow Kenyan teachers to record and submit explainer videos through the admin dashboard. Best videos get promoted. This creates a library of locally-created content over time.

---

## 9. Practical Engagement — Build, Operate, Interact

### The "Do, Don't Just Read" Principle

Finland's curriculum includes mandatory carpentry, cooking, metalwork, and textiles for ALL students. Singapore requires project-based learning in many subjects. CBC mandates "pertinent and contemporary issues" and community service learning.

**How Graspd implements hands-on learning digitally:**

### Type 1: Interactive Simulations

| Simulation                | Subject           | What Student Does                                                                         |
| ------------------------- | ----------------- | ----------------------------------------------------------------------------------------- |
| **Market Day Calculator** | Math              | Set up a market stall: price items, calculate change, manage inventory, track profit/loss |
| **Circuit Lab**           | Science           | Connect virtual components — see current flow, bulb brightness, ammeter readings          |
| **Weather Station**       | Science/Geography | Read instruments, record data, identify patterns, predict weather                         |
| **Shamba Planner**        | Agriculture       | Plan crop rotations, calculate fertilizer needs, manage a water budget                    |
| **Budget Manager**        | Math/Life Skills  | Allocate a family budget. Make trade-offs. See consequences of overspending.              |
| **News Editor**           | English           | Read articles, identify facts vs. opinions, rewrite for clarity and accuracy              |
| **County Assembly**       | Social Studies    | Role-play as a county assembly member: propose a motion, debate, vote                     |
| **Recipe Scaler**         | Math/Home Science | Scale a recipe for different serving sizes — practice fractions and ratios                |

### Type 2: Challenge Projects

Longer-form projects that students complete over days or weeks:

- **"Design a Water Tank"** (Math + Science): Calculate volume needed for a family, choose dimensions, estimate cost of materials
- **"Plan a School Trip"** (Math + Social Studies + English): Choose destination, calculate transport costs, write a permission letter, create an itinerary
- **"Write a Community Newsletter"** (English + Social Studies): Interview (simulated), write articles, layout the newsletter, present to class

### Type 3: What-If Explorations

The AI presents a scenario and lets the student change variables to see what happens:

- "What happens to the food chain if we remove the hawks?"
- "What if Mama Wanjiku planted only maize? How does monoculture affect soil?"
- "What if the county budget for health was doubled but education was halved?"

---

## 10. Study Plans, Notes & Reminders — The System Brain

### The System Brain Concept — Multi-Agent Architecture

The System Brain isn't a single script. It's a **multi-agent system** where autonomous AI agents handle different aspects of the student's journey. Unlike traditional if/then automation, these agents interpret context, negotiate conflicts, and take independent action.

```
┌───────────────────────────────────────────────────────────────────┐
│                    MULTI-AGENT PIPELINE                           │
│                                                                   │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐        │
│  │ Summarizer   │    │ Planner      │    │ Evaluator    │        │
│  │ Agent        │    │ Agent        │    │ Agent        │        │
│  │              │    │              │    │              │        │
│  │ Ingests      │    │ Analyzes     │    │ Checks       │        │
│  │ sessions,    │───▶│ calendar,    │───▶│ coverage vs  │        │
│  │ notes,       │    │ finds time   │    │ deadlines,   │        │
│  │ conversations│    │ blocks,      │    │ adjusts if   │        │
│  │ → extracts   │    │ allocates    │    │ behind or    │        │
│  │ key concepts │    │ study topics │    │ ahead        │        │
│  └──────────────┘    └──────────────┘    └──────────────┘        │
│                                                  │               │
│                                                  ▼               │
│                                          ┌──────────────┐        │
│                                          │ Proactive    │        │
│                                          │ Support      │        │
│                                          │ Agent        │        │
│                                          │              │        │
│                                          │ Monitors     │        │
│                                          │ engagement,  │        │
│                                          │ sends nudges,│        │
│                                          │ offers breaks│        │
│                                          └──────────────┘        │
└───────────────────────────────────────────────────────────────────┘
          │                                        │
          ▼                                        ▼
    KNOWLEDGE GRAPH                          Student-facing:
    (semantic web of                         Study Plan
     concepts, anchors,                      Revisit Suggestions
     skills, content)                        Gap Analysis
                                             Parent/Teacher Reports
```

| Agent                 | Function                       | How It Works                                                                                                          |
| --------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| **Summarizer**        | Automated content extraction   | Ingests session transcripts, notes, and video interactions → extracts key learning objectives and concept summaries   |
| **Planner**           | Predictive scheduling          | Analyzes available time blocks, spaced revisit schedule, subject balance → generates weekly study plans automatically |
| **Evaluator**         | Continuous progress monitoring | Checks curriculum coverage against deadlines, assesses Bloom's level distribution, adjusts schedule dynamically       |
| **Proactive Support** | Behavioral intervention        | Monitors engagement metrics, initiates reminders, suggests breaks, offers encouragement when frustration is detected  |

**Knowledge Graph (Future Architecture):**

The connective tissue binding notes, curriculum, and agents is a **Knowledge Graph** — a semantic web that captures how concepts, skills, learner profiles, and content relate to each other through rich multi-dimensional connections. When a student takes a note or answers a question, the system automatically parses the text, identifies entities, and links them to the personal knowledge graph. This enables the AI to execute highly precise, predictive learning paths. For example: if the Evaluator detects a recurring deficiency in algebra during physics scenarios, the knowledge graph maps that to foundational principles and prompts the Planner to schedule targeted remediation.

_V1 implementation uses structured relational data (pgvector + PostgreSQL). V2 introduces semantic entity extraction via LLM. V3 evolves toward full graph database._

### Smart Notes Features

1. **In-session note capture**: One-click note during any chat message
2. **AI-suggested notes**: "This seems important. Would you like to save a note?"
3. **Voice notes**: Record a voice memo linked to the session
4. **Diagram annotation**: Take a screenshot of an interactive → annotate with text/arrows
5. **Note review mode**: Flash through your notes before a session (like spaced repetition but for your own notes)
6. **Search across all notes**: Full-text search across all sessions and subjects
7. **Export**: Download notes as PDF for offline study

### Study Plan Intelligence

The study plan isn't random. It uses:

- **Anchor recency**: Which concepts are fading? (Haven't been revisited in 5+ days)
- **Attempt difficulty**: Which Bloom's levels is the student struggling with?
- **Subject balance**: Don't let the student only study their favorite subject
- **Energy modeling**: Schedule hard subjects when the student typically performs best (morning vs evening sessions)
- **Exam proximity**: If a KNEC exam date is set, intensify relevant subjects approaching the date
- **Rest mandates**: At least one rest day per week (Finland principle)

### Reminder System

```
Notification Types:
  - study_plan:    "Time for your 9 AM Math session — Ratios"
  - spaced_revisit: "Your Food Chains anchor is 7 days old — quick revisit?"
  - streak_gentle:  "You haven't visited in 3 days — no pressure, but we're here"
  - note_review:    "You have 5 new notes from this week. Quick review?"
  - exam_countdown: "KNEC Mock in 14 days — your plan is adjusted"

Settings:
  - Max 2 notifications/day
  - Quiet hours (configurable)
  - Subject preferences (notify for some, not others)
  - Disable entirely (always an option)
```

---

## 11. Assessment That Isn't Grading — The CBC-Aligned Way

### Why Traditional Grading Fails

| Traditional System      | Problem                                                            |
| ----------------------- | ------------------------------------------------------------------ |
| "You scored 67%"        | Tells you nothing about _what_ you understand or _what_ to work on |
| Letter grades (A, B, C) | Reduces a complex learning journey to a single letter              |
| Class ranking           | Measures you against peers, not against understanding              |
| Pass/fail               | Binary thinking about continuous learning                          |
| GPA                     | Averages across subjects, hiding strengths and weaknesses          |

### Graspd's Assessment Model — The Concept Footprint

**What is tracked:**

- Which sub-strands have been discussed (touched)
- Which sub-strands have demonstrated anchors (understood)
- At what Bloom's level the student demonstrated understanding
- How recently each anchor was recorded (recency)
- How many times the student needed hints before understanding

**What is shown to the student:**

- The **Concept Constellation**: Visual map of what they understand
- **Anchor notes**: Narrative descriptions of their understanding moments
- **Bloom's level indicators**: "You can apply this concept" vs "You can recall this concept" — shown as simple levels, not numbers
- **Growth over time**: How the constellation has expanded over weeks/months

**What is NOT shown:**

- Percentage scores
- Letter grades
- Comparative rankings
- Pass/fail labels
- Any number that could be compared between students

### CBC Rubric Alignment

CBC uses a 4-level rubric for assessment. Graspd maps to this without making it a "grade":

| CBC Level                | Graspd Equivalent       | What It Means                                                                  |
| ------------------------ | ----------------------- | ------------------------------------------------------------------------------ |
| Exceeding Expectations   | 🌟 "Deep understanding" | Student can explain, teach others, connect to new contexts                     |
| Meeting Expectations     | ✦ "Solid understanding" | Student can apply the concept correctly in familiar situations                 |
| Approaching Expectations | ◉ "Getting there"       | Student understands parts but has specific gaps identified                     |
| Below Expectations       | ○ "Not yet"             | Student needs more time with this concept — specific starting points suggested |

The key word is **"not yet"** — never "failed." This is borrowed from Carol Dweck's growth mindset research.

**CBC Grading Sub-Levels (for internal mapping):**

The official CBC uses granular sub-levels under each category. Graspd tracks these internally for the knowledge graph but never exposes raw scores to students:

| Achievement Category          | Sub-Levels | Percentage Range | Internal Points |
| ----------------------------- | ---------- | ---------------- | --------------- |
| Exceeding Expectations (EE)   | EE1, EE2   | 81–100%          | 4 pts           |
| Meeting Expectations (ME)     | ME1, ME2   | 61–80%           | 3 pts           |
| Approaching Expectations (AE) | AE1, AE2   | 41–60%           | 2 pts           |
| Below Expectations (BE)       | BE1, BE2   | 1–40%            | 1 pt            |

These sub-levels power the knowledge graph and multi-agent system behind the scenes — the student only ever sees anchor descriptions and constellation visuals, never points or percentages.

---

## 12. Technical Implementation Roadmap

### Current State Audit (as of March 2026)

**What EXISTS and WORKS:**

- [x] Auth flow (Supabase OTP + Google OAuth, route guards, profile gating)
- [x] Onboarding form (student profile creation)
- [x] Session Configurator (4 modes: Quickfire, Deep Dive, Mock Exam, General Chat)
- [x] CBC RAG pipeline (ingestion, chunking, embedding, QA gen, Cohere rerank)
- [x] Streaming Socratic AI tutor (POST /api/rag/ask with streaming)
- [x] Session CRUD + conversation persistence
- [x] Topic tree (strands/sub-strands via GET /api/rag/topics)
- [x] Strand context / rubric fetching
- [x] Three-column tutoring page (subject sidebar, chat panel, learning path sidebar)
- [x] Per-subject welcome screens with suggestion cards
- [x] Markdown + LaTeX rendering in chat
- [x] Profile page, Settings page, Upload Dashboard
- [x] Admin document upload + ingestion pipeline

**What EXISTS but is PLACEHOLDER:**

- [ ] Dashboard → currently shows DesignSystemShowcase (temp component)
- [ ] Quickfire page → shows "Coming Soon"
- [ ] Right sidebar (LearningPathSidebar) → static demo data, not wired

**What DOESN'T EXIST yet:**

- [ ] Concept anchoring system (no DB tables, no endpoints, no UI)
- [ ] Smart notes
- [ ] Study plans / reminders
- [ ] Voice input/output
- [ ] Interactive exercises
- [ ] Concept constellation visualization
- [ ] Mock exam mode
- [ ] Scenario engine
- [ ] Knowledge graph
- [ ] Multi-agent system

### System Flow Design (Login → Learning)

```
┌─────────┐     ┌──────────────┐     ┌──────────────┐
│  Auth   │────▶│  Onboarding  │────▶│  Dashboard   │
│  Page   │     │  Form        │     │  (Home)      │
│         │     │  (first-time │     │              │
│ OTP /   │     │   only)      │     │ Continue     │
│ Google  │     │              │     │ session,     │
└─────────┘     └──────────────┘     │ anchors,     │
     │                               │ study plan,  │
     │ (returning user)              │ subject cards│
     └──────────────────────────────▶└──────┬───────┘
                                           │
                              ┌────────────┼────────────┐
                              │            │            │
                              ▼            ▼            ▼
                     ┌──────────┐ ┌──────────┐ ┌──────────┐
                     │Session   │ │Quickfire │ │Notes /   │
                     │Config    │ │(direct)  │ │Study Plan│
                     └────┬─────┘ └──────────┘ └──────────┘
                          │
                          ▼
                  ┌──────────────┐
                  │  Tutoring    │
                  │  Page        │
                  │              │
                  │ Chat + Voice │
                  │ + Notes      │
                  │ + Topic Tree │
                  │ + Concept    │
                  │   Panel      │
                  └──────────────┘
```

**Key routing changes needed:**

1. `/` should redirect to `/dashboard` (not `/sessionConfig`) for returning users
2. Dashboard becomes the home hub — session configurator is accessed FROM dashboard
3. Quickfire can be launched directly from dashboard (quick access)
4. Notes and Study Plan get their own pages, accessible from dashboard

### Phase 1: Foundation (Weeks 1–4) — COMPLETED

- [x] CBC RAG pipeline
- [x] Streaming Socratic AI tutor
- [x] Session CRUD + conversation persistence
- [x] Topic tree (strands/sub-strands)
- [x] Auth flow (OTP + Google OAuth)
- [x] Profile + onboarding
- [x] Session configurator → tutoring handoff

### Phase 2: Core System Features (Weeks 5–8)

| Feature            | Backend                                                   | Frontend                                       | Priority |
| ------------------ | --------------------------------------------------------- | ---------------------------------------------- | -------- |
| **Quickfire mode** | `GET /api/rag/questions`, `POST /api/rag/evaluate-answer` | QuickfirePage, question cards, verdict display | HIGH     |
| **Dashboard**      | `GET /api/rag/anchors`, session history                   | DashboardPage with subject cards, anchor feed  | HIGH     |
| **Smart Notes**    | `notes` table + CRUD endpoints                            | Notes panel in tutoring, standalone notes page | HIGH     |
| **Study Plan v1**  | `study_plans` table + AI generation endpoint              | Study plan view on dashboard                   | MEDIUM   |

### Phase 3: Differentiation Features (Weeks 9–14)

| Feature                       | Backend                                               | Frontend                                          | Priority |
| ----------------------------- | ----------------------------------------------------- | ------------------------------------------------- | -------- |
| **Voice input**               | None (browser Speech API → text sent to existing RAG) | Microphone button, speech-to-text in chat         | HIGH     |
| **Voice output**              | TTS endpoint (or client-side SpeechSynthesis)         | Audio player for AI responses, auto-play option   | HIGH     |
| **Concept Constellation**     | Anchor aggregation endpoint                           | Force-directed graph with D3.js / `@visx/network` | MEDIUM   |
| **Mock Exam mode**            | `POST /api/rag/generate-exam`, batch evaluation       | ExamPage with document layout, timer, submission  | MEDIUM   |
| **Curated video integration** | `curated_videos` table + embed endpoint               | YouTube embed in chat, video suggestion system    | MEDIUM   |

### Phase 4: System Brain (Weeks 15–20)

| Feature                          | Backend                                                      | Frontend                                          | Priority |
| -------------------------------- | ------------------------------------------------------------ | ------------------------------------------------- | -------- |
| **Study Plan v2 (AI-generated)** | Smart plan generation with anchor/gap analysis               | Weekly plan view, drag-to-rearrange, reminders    | HIGH     |
| **Push notifications**           | Service Worker registration, notification dispatch           | Notification permission flow, preference settings | MEDIUM   |
| **Scenario Engine v1**           | Scenario table, challenge progression, multi-subject anchors | Scenario page with interactive challenges         | MEDIUM   |
| **Interactive exercises**        | Exercise schema, state validation endpoint                   | React interactive components (drag-drop, sliders) | HIGH     |
| **Offline study plan**           | Service Worker caching of plan + notes                       | PWA capabilities, offline indicator               | MEDIUM   |

### Phase 5: Expansion (Weeks 21+)

| Feature                                       | Priority |
| --------------------------------------------- | -------- |
| Parent dashboard                              | HIGH     |
| Teacher dashboard + classroom management      | HIGH     |
| Community video submissions                   | MEDIUM   |
| Advanced interactives (circuit builder, etc.) | MEDIUM   |
| Mobile app (React Native or PWA-first)        | HIGH     |
| Multi-language support (full Kiswahili UI)    | MEDIUM   |
| Collaboration features (study groups)         | LOW      |
| WhatsApp integration (for reminders)          | MEDIUM   |

---

## 13. What Graspd Does That Nobody Else Does

| Capability                    | Khan Academy         | Duolingo     | Quizlet         | Google Classroom | **Graspd**       |
| ----------------------------- | -------------------- | ------------ | --------------- | ---------------- | ---------------- |
| **CBC-aligned content**       | ❌                   | ❌           | ❌              | ❌               | ✅               |
| **Kenyan context**            | ❌                   | ❌           | ❌              | ❌               | ✅               |
| **Socratic AI tutor**         | ✅ (Khanmigo)        | ❌           | ❌              | ❌               | ✅               |
| **Voice tutoring**            | ❌                   | ✅ (limited) | ❌              | ❌               | ✅               |
| **Concept anchoring**         | ❌                   | ❌           | ❌              | ❌               | ✅               |
| **Smart notes**               | ❌                   | ❌           | ✅ (flashcards) | ❌               | ✅               |
| **AI study plans**            | ❌                   | ✅ (lessons) | ❌              | ✅ (assignments) | ✅               |
| **Spaced revisit**            | ✅ (mastery)         | ✅           | ✅ (SRS)        | ❌               | ✅               |
| **KNEC mock exams**           | ❌                   | ❌           | ❌              | ❌               | ✅               |
| **Scenario engine**           | ❌                   | ❌           | ❌              | ❌               | ✅               |
| **Interactive simulations**   | ❌                   | ❌           | ❌              | ❌               | ✅               |
| **Anti-cramming design**      | ❌                   | ❌           | ❌              | ❌               | ✅               |
| **No gamification**           | ❌ (badges)          | ❌ (streaks) | ❌ (streaks)    | ✅               | ✅               |
| **Concept constellation**     | ❌                   | ❌           | ❌              | ❌               | ✅               |
| **Bloom's-driven difficulty** | ❌                   | ❌           | ❌              | ❌               | ✅               |
| **Offline study plans**       | ❌                   | ✅ (lessons) | ❌              | ❌               | ✅               |
| **Parent dashboard**          | ❌                   | ❌           | ❌              | ✅               | ✅ (planned)     |
| **Free**                      | ✅ (Khanmigo: $4/mo) | Freemium     | Freemium        | ✅               | Target: Freemium |

---

## The Bottom Line

Graspd isn't building a chatbot. It's building a **learning environment** — a place where a Kenyan Grade 7 student can:

1. **Open the app** and feel like they've entered their personal learning space
2. **See their understanding** as a constellation of glowing concepts, not a grade sheet
3. **Talk to their tutor** — literally speak and hear responses — about fractions, photosynthesis, or grammar
4. **Take notes** that are linked to what they were learning and when
5. **Follow a study plan** that knows their strengths, weaknesses, and schedule
6. **Practice with Quickfire** for sharp skill training
7. **Simulate KNEC exams** to build exam confidence without exam anxiety
8. **Explore scenarios** that connect math, science, and agriculture using their own community as the context
9. **Build and interact** — not just read and type, but manipulate, arrange, create, and discover
10. **Never be graded** — only be shown what they understand, what they're working toward, and what to revisit

This is what Finland does at a systemic level. What Singapore does at a mastery level. What Khanmigo does at an AI level. What Kenya's CBC is trying to do at a policy level.

Graspd brings all four together into a single product, built for the Kenyan student, with a design language that makes learning feel like the future.

**The moat isn't any single feature. The moat is the integration of all of them into one coherent, beautiful, deeply-thought-through system that no one has built yet.**

---

_This document should be treated as a living blueprint. Revisit monthly. Update as research evolves and features ship._
