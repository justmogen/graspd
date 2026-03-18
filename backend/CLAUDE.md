# PROJECT CONTEXT: Graspd (AI-Powered EdTech SaaS)

## <project_mission>

We are building a state-of-the-art web-based AI tutoring platform tailored specifically for the Kenyan Competency-Based Curriculum (CBC) and KNEC exams, targeting Junior and Senior School students (Grades 4-10).
**Core Philosophy:** - **Anti-Cramming:** The AI must never just give the final answer. It must use the Socratic method to explain the _reasoning_ behind concepts.

- **Hyper-Local Context:** AI-generated examples must use local Kenyan contexts (e.g., matatu fares, local markets, farming yields).
- **The "Clean Room" Legal Strategy:** We DO NOT scan or store copyrighted textbooks. Instead, we use a Retrieval-Augmented Generation (RAG) pipeline built entirely on public domain KICD (Kenya Institute of Curriculum Development) syllabus designs and Schemes of Work. The AI generates original, synthetic questions dynamically based on these syllabus rules.
  </project_mission>

## <architecture_and_stack>

We are using a decoupled, highly scalable architecture optimized for AI streaming.

### Frontend (Unified Web App for Students, Parents, and Admins)

- **Framework:** React + Vite (Single Page Application).
- **State Management:** TanStack Query (for server state and caching) + Zustand (for client UI state).
- **Styling & UI:** Tailwind CSS v4 + Shadcn UI + Framer Motion (for fluid animations).

### Backend (The Engine)

- **Framework:** Node.js + Express.js (Strict TypeScript).
- **AI Integration:** Vercel AI SDK (`ai` and `@ai-sdk/openai`).
- **Authentication:** Supabase Auth (stateless JWT, Row Level Security).
- **Database:** Supabase (PostgreSQL) managed via **Drizzle ORM**.
- **Vector Search:** `pgvector` extension natively in Supabase (using `text-embedding-3-small`).
  </architecture_and_stack>

## <design_system>

The UI strictly follows a premium, 2025 "Post-Neumorphism" aesthetic.

- **Typography:** `Plus Jakarta Sans` (Clean, geometric, modern).
- **Dark Mode (Default):** Deep spatial void (`#0B0F19`) background, not pure black. Surface cards are slightly elevated (`#151A26`).
- **Accents:** Deep Indigo (`#6366F1`) and Vibrant Coral (`#FF8787`).
- **Geometry:** Modern "pill-like" border radii (12px default, 24px for large cards).
- **Glassmorphism:** Use CSS `backdrop-filter: blur(16px)` heavily for cards and floating navigation. Overlays should use a 1px solid border with `rgba(255, 255, 255, 0.15)` to create a premium glass-edge reflection.
  </design_system>

## <database_schema_blueprint>

When writing Drizzle ORM schemas or querying the database, adhere to this relational structure:

1. **Users & Auth:** `users` (managed via Supabase Auth), `student_profiles`, `parent_profiles`, `accessibility_settings`.
2. **KICD Curriculum Hierarchy:** `subjects` -> `strands` -> `sub_strands` -> `learning_outcomes`.
3. **Pacing:** `schemes_of_work` (maps a week/term to a specific `sub_strand`).
4. **Vector RAG Engine:** `syllabus_vectors` (Stores the `learning_outcome` text and a 1536-dimensional `embedding` using `pgvector`).
5. **Dynamic Assessments:** `study_sessions`, `dynamic_answers` (Stores the dynamically AI-generated question, the student's multimodal input, and the AI's grading/feedback).
   </database_schema_blueprint>

## <core_agent_workflows>

When generating code for this project, adhere to these operational rules:

1. **AI Streaming:** Always use the Vercel AI SDK (`streamText`, `generateObject`) in the Express backend to stream responses to the frontend. Use the `useChat` hook on the React frontend.
2. **KDPA Compliance (Privacy):** When writing backend prompts for the LLM, ensure code strips out Personally Identifiable Information (PII) like the student's real name before sending data to OpenAI.
3. **The Data Pipeline:** When writing the RAG data ingestion scripts, the flow MUST be: Pull PDF from Supabase Storage -> Parse to Markdown (e.g., via Docling) -> Split by Markdown headers (Semantic Chunking) -> Embed via OpenAI -> Insert into `syllabus_vectors` table using Drizzle.
4. **Responsive Web Design:** Since this is a web application replacing a mobile app, all Tailwind CSS classes must be meticulously mobile-responsive first (`sm:`, `md:`, `lg:`), ensuring the student study canvas works perfectly on a phone screen or a laptop.

## <development_rules>

- Write strict TypeScript. Avoid `any` types.
- Break large React components into smaller, reusable Shadcn-style components.
- Prioritize Drizzle ORM for all database interactions. Do not write raw SQL unless absolutely necessary for complex vector math.
- For UI components, refer to the `<design_system>` section to ensure color and styling accuracy.

## AI Context References

Before writing any code for state management, styling, or AI streaming, you MUST read the respective documentation files located in the `../.context/` directory to ensure you are using the latest syntax.
