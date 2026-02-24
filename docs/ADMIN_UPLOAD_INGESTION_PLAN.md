## The Core Idea

No more dumping PDFs into a folder and running CLI commands. An admin opens a web page, picks a file, fills a short form (grade, subject, content type), clicks Upload — and watches a live progress feed as the system parses, chunks, embeds, and generates QA pairs.

```
Admin Browser                   Express API                Supabase
─────────────                   ───────────                ────────
 [Upload Form]                                            
  grade: 7                                                
  subject: math          POST /api/admin/upload           
  type: notes       ─────────────────────────►  Storage: curriculum-pdfs/
  file: notes.pdf                                  grade_7/math/notes/notes.pdf
                                                  
                          INSERT curriculum_documents      
                          { parseStatus: 'pending' }  ──► DB row created
                                                  
                    ◄──── 200 { documentId, status }      
                                                  
 [Live Progress Feed]                                     
  ● Uploaded ✓            Supabase Realtime subscription  
  ● Parsing...       ◄────── row updated: parseStatus     
  ● Chunked (42 chunks)       = 'parsed'                  
  ● Embedding...     ◄────── row updated: embedStatus     
  ● Done ✓                    = 'embedded'                
```

---

## 1. What the Admin Sees (Frontend)

### Upload Form — Dead Simple

```
┌─────────────────────────────────────────────────────┐
│  📄 Upload Curriculum Document                       │
│                                                      │
│  Grade       [ 7          ▾ ]   ← dropdown: 4–10    │
│  Subject     [ Mathematics ▾ ]   ← dropdown from enum│
│  Type        [ Notes       ▾ ]   ← dropdown from enum│
│  Term        [ 1           ▾ ]   ← optional: 1/2/3   │
│  Year        [ 2024        ]     ← optional: for exams│
│                                                      │
│  ┌─────────────────────────────────────────────┐     │
│  │                                             │     │
│  │   Drop PDF here or click to browse          │     │
│  │   📎 TERM-1-GRADE-7-MATH-NOTES.pdf (2.4MB) │     │
│  │                                             │     │
│  └─────────────────────────────────────────────┘     │
│                                                      │
│              [ Upload & Process ]                     │
└─────────────────────────────────────────────────────┘
```

**Validation rules:**
- File must be `.pdf` (frontend + backend check)
- Max size: 50 MB (Supabase Storage free tier limit)
- Grade, Subject, Type are required
- Term is optional (relevant for schemes/lesson plans)
- Year is optional (relevant for KNEC exams)

### Live Progress Card — After Upload

Once a file is uploaded, a progress card appears. The admin can upload more files while previous ones process.

```
┌─────────────────────────────────────────────────────┐
│  TERM-1-GRADE-7-MATH-NOTES.pdf                      │
│  Grade 7 · Mathematics · Notes · Term 1              │
│                                                      │
│  ✅  Uploaded to storage                 0s          │
│  ✅  Parsing complete                    28s         │
│  ✅  42 text chunks · 3 images           —           │
│  ⏳  Embedding (batch 4/9)...            2m 10s      │
│  ○  QA generation                       —           │
│                                                      │
│  ████████████████░░░░░░░░  62%                       │
│                                                      │
└─────────────────────────────────────────────────────┘
```

### Document Library — All Uploaded Files

A simple table showing every document, its status, and action buttons.

```
┌──────────────────────────────────────────────────────────────────────┐
│  📚 Curriculum Documents                    [+ Upload New]           │
│                                                                      │
│  Grade ▾ │ Subject ▾ │ Type ▾ │ Status ▾                            │
│  ────────┼───────────┼────────┼──────────────────────────────────── │
│  7       │ Math      │ Notes  │ ✅ Embedded (42 chunks, 12 QA)      │
│  7       │ English   │ Notes  │ ✅ Embedded (38 chunks, 9 QA)       │
│  7       │ Science   │ Exam   │ ⏳ Parsing...                       │
│  7       │ General   │ Exam   │ ❌ Parse failed  [Retry] [Delete]   │
│                                                                      │
│  Showing 4 of 46 documents                           [← 1 2 3 →]   │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 2. File Storage Structure (Supabase Storage)

One bucket: `curriculum-pdfs`. Structured paths derived from the metadata the admin provides.

```
curriculum-pdfs/
  grade_7/
    mathematics/
      notes/
        term_1/
          TERM-1-GRADE-7-MATH-NOTES.pdf
          TERM-1-GRADE-7-MATH-NOTES.pdf.docling.json   ← Colab sidecar
      knec_exam/
        2024/
          MAT_1_20240927130827946Regular.pdf
          MAT_1_20240927130827946Regular.pdf.docling.json
    integrated_science/
      scheme_of_work/
        ...
  grade_8/
    ...
```

**Path formula:**
```
curriculum-pdfs/{grade}_{N}/{subject}/{content_type}/[term_{T}/|{year}/]{filename}
```

**Why Supabase Storage, not local disk?**

| Local disk | Supabase Storage |
|---|---|
| Files stuck on one machine | Accessible from Colab, server, local dev |
| No backup | Supabase handles replication + CDN |
| Admin must SSH/SCP to add files | Admin clicks a button in the browser |
| Colab can't access them | Colab downloads via Supabase client |
| Can't serve images to frontend | Direct URLs for curriculum images |

---

## 3. Backend API (Express Routes)

Three new routes. That's it.

### `POST /api/admin/upload`

Receives the file + metadata, stores in Supabase Storage, creates the DB record.

```typescript
// Pseudocode — what the route does
async function handleUpload(req, res) {
  // 1. Validate metadata (Zod)
  const { grade, subject, contentType, term, year } = validate(req.body);
  const file = req.file; // multer middleware

  // 2. Build storage path
  const storagePath = buildStoragePath(grade, subject, contentType, term, year, file.originalname);

  // 3. Upload to Supabase Storage
  await supabase.storage.from('curriculum-pdfs').upload(storagePath, file.buffer);

  // 4. Hash the file
  const fileHash = sha256(file.buffer);

  // 5. Insert curriculum_documents row
  const [doc] = await db.insert(curriculumDocuments).values({
    filePath: storagePath,
    fileHash,
    grade, subject, contentType, term, year,
    title: humanize(file.originalname),
    parseStatus: 'pending',
    embedStatus: 'pending',
  }).returning({ id: curriculumDocuments.id });

  // 6. Kick off ingestion (fire-and-forget, or queue)
  triggerIngestion(doc.id);

  res.json({ documentId: doc.id, status: 'pending', storagePath });
}
```

### `GET /api/admin/documents`

List all documents with filtering. Powers the Document Library table.

```typescript
// Query params: ?grade=7&subject=mathematics&status=embedded&page=1
// Returns: { documents: [...], total: 46 }
```

### `POST /api/admin/documents/:id/retry`

Re-trigger ingestion for a failed document.

```typescript
// Resets parseStatus/embedStatus to 'pending', re-triggers pipeline
```

---

## 4. Live Progress — How It Works

**The killer feature: Supabase Realtime.** We already use Supabase. It has built-in Realtime subscriptions on Postgres changes. Zero extra infrastructure.

```typescript
// Frontend — subscribe to a document's progress
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

supabase
  .channel('doc-progress')
  .on(
    'postgres_changes',
    {
      event: 'UPDATE',
      schema: 'public',
      table: 'curriculum_documents',
      filter: `id=eq.${documentId}`,
    },
    (payload) => {
      // payload.new has: parseStatus, embedStatus, chunkCount, errorMessage
      updateProgressUI(payload.new);
    }
  )
  .subscribe();
```

**What the pipeline already does that makes this work:**
- `ingestPipeline.ts` already updates `parseStatus` after parsing
- `ingestPipeline.ts` already updates `embedStatus` after embedding
- `ingestPipeline.ts` already writes `errorMessage` on failure

**One small addition needed:** Update `chunkCount` after parsing so the UI can show "42 chunks". That's a one-liner in the pipeline.

**Progress granularity we get for free:**

| Pipeline Step | DB Update | UI Shows |
|---|---|---|
| Upload complete | Row inserted (`pending/pending`) | ✅ Uploaded |
| Parse done | `parseStatus → 'parsed'`, `chunkCount → 42` | ✅ Parsed (42 chunks) |
| Parse failed | `parseStatus → 'failed'`, `errorMessage` | ❌ Failed: {reason} |
| Embed done | `embedStatus → 'embedded'` | ✅ Embedded |
| Embed failed | `embedStatus → 'failed'`, `errorMessage` | ❌ Embed failed |

**For even finer progress (optional):** Add a `pipelineStep` text column:
```
'uploading' → 'parsing' → 'chunked' → 'captioning' → 'embedding' → 'qa_generating' → 'done'
```
Each step update triggers a Realtime event. The frontend maps it to the progress card steps.

---

## 5. Ingestion: Where Does It Run?

Three options, starting simplest:

### Option A: Same Server (Simplest Start)

```
Admin upload → Express stores file → Express runs pipeline in background
```

- Express downloads the PDF from Supabase Storage to a temp dir
- Spawns the Python subprocess (Docling) on the same machine
- Works today with zero new infrastructure
- **Downside:** CPU-bound Docling blocks the server; slow on cheap hosting

**Best for:** Development, small corpus (<50 docs), initial launch.

### Option B: Colab as Parse Worker (Best for Free GPU)

```
Admin upload → Express stores file → Colab polls for pending docs → parses on GPU
                                   → writes sidecar → Express embeds
```

**How the Colab <→ Supabase loop works:**

```python
# In Colab notebook — runs continuously or on-demand
from supabase import create_client

supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

# 1. Find pending documents
pending = supabase.table('curriculum_documents') \
    .select('id, file_path') \
    .eq('parse_status', 'pending') \
    .execute()

for doc in pending.data:
    # 2. Download PDF from Supabase Storage
    pdf_bytes = supabase.storage.from_('curriculum-pdfs').download(doc['file_path'])
    save_to_temp(pdf_bytes)

    # 3. Parse with Docling (GPU-accelerated)
    result = parse_pdf(temp_path)  # ~25s on T4 vs ~10min on CPU

    # 4. Upload sidecar JSON to Supabase Storage
    sidecar_path = doc['file_path'] + '.docling.json'
    supabase.storage.from_('curriculum-pdfs').upload(sidecar_path, json.dumps(result))

    # 5. Update DB status → triggers Supabase Realtime → admin sees "Parsed ✅"
    supabase.table('curriculum_documents') \
        .update({'parse_status': 'parsed', 'chunk_count': len(result['textChunks'])}) \
        .eq('id', doc['id']) \
        .execute()
```

Then the Node server detects `parseStatus = 'parsed'`, downloads the sidecar, and runs embedding + QA gen.

**Colab trigger options:**
1. **Manual:** Admin runs the notebook cell when they see pending docs
2. **Auto-poll:** Notebook runs a loop checking every 30s for pending docs
3. **Webhook (advanced):** Express sends a request to a Colab-hosted endpoint via ngrok

**Best for:** Production with free-tier budget. GPU parsing, no server costs.

### Option C: Dedicated Worker (Scale)

```
Admin upload → Express stores file → BullMQ job → Worker process runs pipeline
```

- Use BullMQ (Redis-backed job queue) for background processing
- Worker is a separate Node process (can run on same or different machine)
- Job retry, priority, concurrency controls built-in
- **Downside:** Needs Redis; more moving parts

**Best for:** When you have 500+ docs or multiple concurrent admins.

### Recommendation: Start with A, graduate to B

Option A for development and first launch. Switch to B when you want GPU speed. The pipeline code doesn't change — Option B just pre-populates the sidecar JSON that `pdfChunker.ts` already looks for.

---

## 6. Modified Pipeline: Storage-Aware Ingestion

The current pipeline reads PDFs from local disk. We need a thin adapter layer that reads from Supabase Storage instead.

```
CURRENT:  walkPdfFiles(localDir) → read from disk → parse
NEW:      fetchPendingDocs(db)   → download from Storage → check sidecar → parse/skip → embed
```

### What Changes in the Code

| File | Change | Size |
|---|---|---|
| `ingestPipeline.ts` | Add `runSingleDocument(docId)` function that works on one doc from DB/Storage instead of walking a folder | ~50 lines |
| `pdfChunker.ts` | Already handles sidecars ✅. Add: download from Storage to temp dir if not local | ~15 lines |
| `embedder.ts` | No change ✅ | — |
| `qaGenerator.ts` | No change ✅ | — |
| `imageCaptioner.ts` | No change ✅ | — |
| **New:** `src/api/admin.ts` | Express routes: upload, list, retry | ~100 lines |
| **New:** `src/api/middleware/auth.ts` | Supabase JWT verification | ~30 lines |
| **New:** `src/index.ts` | Express server entry point | ~40 lines |

**Total new code:** ~235 lines. No refactors of existing working code.

---

## 7. Full Flow Diagram

```
                        ADMIN BROWSER
                       ┌─────────────┐
                       │ Upload Form │
                       │ + Metadata  │
                       └──────┬──────┘
                              │ POST /api/admin/upload
                              │ multipart/form-data
                              ▼
                     ┌─────────────────┐
                     │  EXPRESS SERVER  │
                     │                 │
                     │ 1. Validate     ├────────────────┐
                     │ 2. Upload to    │                │
                     │    Supabase     │                ▼
                     │    Storage      │       ┌──────────────┐
                     │ 3. Insert DB    │       │   SUPABASE   │
                     │    row (pending)├──────►│   Storage    │
                     │ 4. Return 200   │       │   + DB       │
                     └────────┬────────┘       └──────┬───────┘
                              │                       │
          ┌───────────────────┤                       │ Realtime
          │ fire-and-forget   │                       │ subscription
          ▼                   │                       ▼
   ┌──────────────┐          │              ┌──────────────┐
   │ OPTION A:    │          │              │ ADMIN BROWSER│
   │ Same-server  │          │              │              │
   │ pipeline     │          │              │ ● Uploaded ✅│
   │ (CPU parse)  │          │              │ ● Parsing... │
   └──────────────┘          │              │ ● Embedding  │
          OR                  │              │ ● QA gen     │
   ┌──────────────┐          │              └──────────────┘
   │ OPTION B:    │          │
   │ Colab polls  │◄─────────┘ (polls for parseStatus='pending')
   │ pending docs │
   │ T4 GPU parse │
   │ uploads      │
   │ sidecar JSON │───► Supabase Storage
   │ updates DB   │───► parseStatus='parsed'  → Realtime → Admin sees ✅
   └──────────────┘
          │
          │ Node server detects 'parsed' status
          │ downloads sidecar, runs embed + QA
          ▼
   ┌──────────────────────┐
   │ embedder.ts          │
   │ → Cohere API         │
   │ qaGenerator.ts       │
   │ → Groq API           │
   │ Updates: 'embedded'  │───► Realtime → Admin sees ✅ Done
   └──────────────────────┘
```

---

## 8. Tech Stack (Only What We Add)

| Piece | Library | Why |
|---|---|---|
| File upload middleware | `multer` | Standard Express file handling, in-memory buffer → Supabase |
| Input validation | `zod` | Already in the project |
| Supabase Storage client | `@supabase/supabase-js` | Already in the project |
| Realtime subscriptions | `@supabase/supabase-js` | Already in the project — zero new deps for live progress |
| Frontend framework | React + Vite | Already in CLAUDE.md spec |
| Frontend state | TanStack Query | Already in CLAUDE.md spec — perfect for polling + cache |
| Progress UI | Framer Motion | Already in CLAUDE.md spec — smooth step animations |
| Dropzone | `react-dropzone` | 1 tiny dep, great DX for drag-and-drop upload |

**New npm deps: `multer` + `react-dropzone`. That's it.**

---

## 9. Implementation Order

### Sprint 1 — Backend (2–3 days)

```
1. Create src/index.ts          — Express server, cors, dotenv
2. Create src/api/admin.ts      — Upload + list + retry routes
3. Add multer middleware         — File parsing
4. Add runSingleDocument()       — Pipeline function for one doc from Storage
5. Add pipelineStep column       — Finer progress granularity
6. Test: curl upload → check DB → check Storage → check pipeline runs
```

### Sprint 2 — Frontend Admin Shell (2–3 days)

```
1. Scaffold React + Vite app     — graspd-web/ or within monorepo
2. Upload form component          — Grade/Subject/Type dropdowns + dropzone
3. Document library table          — TanStack Query fetches /api/admin/documents
4. Live progress card              — Supabase Realtime subscription
5. Retry/Delete actions            — Wire to API
```

### Sprint 3 — Colab Integration (1–2 days)

```
1. Create graspd_parse_colab.ipynb
2. Cell: install docling + supabase-py
3. Cell: poll for pending → download → parse → upload sidecar → update DB
4. Test: upload via frontend → Colab parses → frontend shows ✅
```

**Total: ~6–8 working days to fully working admin upload → live ingestion.**

---

## 10. What This Looks Like Day-to-Day

### Adding new Grade 8 content:

1. Admin opens `https://graspd.app/admin`
2. Clicks "Upload New"
3. Selects: Grade 8 / Mathematics / Notes / Term 1
4. Drops the PDF
5. Clicks "Upload & Process"
6. Watches the progress card:
   - ✅ Uploaded (instant)
   - ⏳ Waiting for parse... (Colab picks it up in <30s)
   - ✅ Parsed — 38 chunks, 5 images (28s on T4)
   - ⏳ Embedding batch 2/8...
   - ✅ Embedded
   - ⏳ Generating QA pairs...
   - ✅ Done — 38 chunks, 12 QA pairs
7. The content is immediately searchable by students

### Bulk upload for a new grade:

1. Admin selects Grade 8 / Mathematics / Notes
2. Drops 15 PDFs at once
3. Progress cards stack — each file progresses independently
4. Colab processes them sequentially on GPU (~7 min total)
5. Embedding runs in parallel with parsing (next file parses while current embeds)

---

## 11. Security Notes

| Concern | Approach |
|---|---|
| Admin-only access | Supabase Auth — admin role check in JWT middleware |
| File validation | Multer file filter (PDF only) + Zod for metadata + file size cap |
| API keys | Never sent to frontend. Colab uses Supabase service key only (no LLM keys) |
| Storage access | Supabase RLS: `curriculum-pdfs` bucket is private. Only authenticated admins can upload. Public read blocked. |
| Upload limits | Express rate limiter on `/api/admin/upload` — 10 uploads/min |

---

## 12. Open Decisions

1. **Monorepo or separate frontend repo?** Recommendation: monorepo with `apps/web/` and `apps/api/`. Easier to share types.
2. **Batch upload UI:** Allow multi-file drag with shared metadata (same grade/subject/type) or require per-file metadata?
3. **Colab scheduling:** Manual run vs auto-poll loop vs GitHub Action trigger?
4. **Florence-2 captioning in Colab:** Build now or add after basic flow works?
5. **Admin auth:** Hardcoded admin email list, or full RBAC with roles table?

---

## Summary

**What makes this "senior principal engineer" thinking:**

- **Files live in Supabase Storage**, not on anyone's laptop. Colab, server, and dev machines all access the same source of truth.
- **The pipeline is triggered by data state** (DB row with `pending` status), not by CLI commands. Any consumer — Express, Colab, cron job — can pick up work.
- **Live progress is free** via Supabase Realtime. No WebSocket server, no polling endpoints, no SSE setup. The pipeline already updates the DB — the UI just subscribes.
- **Colab is a stateless worker.** It polls for work, does GPU-heavy parsing, writes results back. If it crashes, work stays `pending` and gets retried.
- **The admin form replaces `pathParser.ts` guesswork.** The human tells us grade/subject/type explicitly — no more "unrecognised path layout" errors.
- **Total new dependencies: 2** (`multer` + `react-dropzone`). Everything else is already in the stack.
