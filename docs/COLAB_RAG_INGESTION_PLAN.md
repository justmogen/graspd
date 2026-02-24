## 1. Where We Are Today (Current Pipeline)

```
Local Machine (CPU)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

PDF files on disk
     │
     ▼
┌─────────────────┐    Node spawns Python subprocess
│  pdfChunker.ts  │───► parse_pdf.py (Docling + RapidOCR)
└─────────────────┘    ⏱️ 3–10 min per PDF on CPU ← BOTTLENECK
     │
     ▼
┌─────────────────┐    chunker.py: heading detection,
│   chunker.py    │    400-token sliding window, strand tagging
└─────────────────┘
     │
     ▼
┌─────────────────┐    Gemini 2.0 Flash (15 RPM free)
│imageCaptioner.ts│    45s retry delays on 429
└─────────────────┘    ⏱️ ~4 min per image ← BOTTLENECK
     │
     ▼
┌─────────────────┐    Cohere embed-multilingual-v3.0
│   embedder.ts   │    50 chunks/batch, 12s inter-batch
└─────────────────┘    100K tokens/min cap
     │
     ▼
┌─────────────────┐    Groq llama-3.3-70b-versatile
│  qaGenerator.ts │    3 QA pairs per chunk × Bloom's tags
└─────────────────┘    30 RPM free tier
     │
     ▼
   Supabase (pgvector 1024-dim)
```

### Current Bottlenecks

| Step | Time per PDF | Why |
|---|---|---|
| **Docling parse** | 3–10 min | Deep learning layout model + RapidOCR on CPU. No GPU = sequential convolution inference |
| **Image captioning** | ~4 min/image | Gemini free tier: 15 RPM + daily quota exhaustion |
| **Embedding** | ~2 min/doc (516 chunks) | Cohere trial: 100K tokens/min, 12s inter-batch delay |
| **QA generation** | ~3 min/doc | Groq: 30 RPM, 6K tokens/min on free tier |
| **Total (46 PDFs, skip images)** | **~3–4 hours** | CPU-bound parsing dominates |

---

## 2. What Colab Gives Us

### Free Tier Resources
| Resource | Free Colab | Colab Pro ($10/mo) |
|---|---|---|
| GPU | T4 (16GB VRAM) | T4/A100 (40GB) |
| TPU | v2-8 (limited) | v2-8 (priority) |
| RAM | 12.7 GB | 25–50 GB |
| Session length | ~12 hrs (idle timeout ~90 min) | 24 hrs |
| Disk | 100 GB (ephemeral) | 150+ GB |

### Docling on T4 GPU — Expected Speedup

Docling uses a **deep learning layout model** (LayoutLMv3 or similar) + **RapidOCR** (based on PaddleOCR/PyTorch). Both are heavily CUDA-accelerable:

| Component | CPU Time | T4 GPU Time | Speedup |
|---|---|---|---|
| Layout model inference | ~20s/page | ~0.5s/page | **40×** |
| RapidOCR text detection | ~8s/page | ~0.3s/page | **25×** |
| RapidOCR recognition | ~5s/page | ~0.2s/page | **25×** |
| Image extraction (Pillow) | ~0.1s/page | ~0.1s/page | 1× (CPU-bound) |
| **Total per 20-page PDF** | **~11 min** | **~25 sec** | **~25×** |

**Conservative estimate for our 46-PDF corpus:**
- CPU (current): ~3–4 hours for parsing alone
- T4 GPU: **~8–12 minutes** for all 46 PDFs (including overhead)
- A100 (Colab Pro): **~3–5 minutes**

This turns a multi-hour overnight job into something you can run while making tea.

---

## 3. Proposed Architecture: Colab as a Parse Farm

The key insight: **Colab handles the GPU-heavy work (parsing + optional captioning), then writes sidecar JSON files that the Node pipeline consumes instantly.**

```
┌──────────────────────────────────────────────────────────┐
│  GOOGLE COLAB (T4 GPU)                                   │
│                                                          │
│  graspd_parse_colab.ipynb                                │
│  ┌──────────────────────────────────────────────────┐    │
│  │ Cell 1: Mount Google Drive / clone repo           │    │
│  │ Cell 2: pip install docling torch Pillow          │    │
│  │ Cell 3: Batch parse all PDFs                      │    │
│  │          parse_pdf.py → .docling.json sidecars    │    │
│  │ Cell 4: (Optional) GPU image captioning           │    │
│  │          florence-2 / llava-1.5 local VLM         │    │
│  │ Cell 5: Sync sidecars back to Drive / download    │    │
│  └──────────────────────────────────────────────────┘    │
│                                                          │
│  Output: <pdf_name>.pdf.docling.json per file            │
│          placed alongside the original PDF               │
└──────────────────────────────────────────────────────────┘
           │
           │  Download / Drive sync / git push
           ▼
┌──────────────────────────────────────────────────────────┐
│  LOCAL / PRODUCTION SERVER (Node.js)                     │
│                                                          │
│  pnpm ingest --grade=7                                   │
│  ┌──────────────────────────────────────────────────┐    │
│  │ pdfChunker.ts checks for .docling.json sidecar   │    │
│  │   ✅ Found → read JSON instantly (0s)             │    │
│  │   ❌ Missing → fall back to Python subprocess     │    │
│  │                                                    │    │
│  │ embedder.ts → Cohere API (unchanged)              │    │
│  │ qaGenerator.ts → Groq API (unchanged)             │    │
│  └──────────────────────────────────────────────────┘    │
│                                                          │
│  All API calls (embed, QA) run from the server           │
│  Never from Colab — keeps API keys off Colab             │
└──────────────────────────────────────────────────────────┘
```

### Why This Split?

| Concern | Colab ✅ | Local/Server ✅ |
|---|---|---|
| GPU-intensive PDF parsing | ✅ T4 GPU, fast | ❌ CPU, painfully slow |
| API key security | ❌ Colab secrets leak risk | ✅ Keys stay in .env |
| Supabase writes | ❌ Networking issues + latency | ✅ Direct, low-latency |
| Idempotent re-runs | ✅ Sidecar = pure function (PDF → JSON) | ✅ Hash-based skip logic |
| Works offline / no GPU | N/A | ✅ Falls back to Python subprocess |

---

## 4. The Sidecar JSON Contract

Already implemented in `pdfChunker.ts` — the Node pipeline checks for `<pdf_path>.docling.json` before spawning Python.

```jsonc
// graspd_curriculumn_rag/grade_7/.../NOTES.pdf.docling.json
{
  "textChunks": [
    {
      "chunkIndex": 0,
      "chunkType": "text",
      "chunkText": "Living things depend on air for …",
      "tokenCount": 287,
      "sectionHeading": "1.0 Breathing and Gaseous Exchange",
      "strand": "1.0 Breathing and Gaseous Exchange",
      "subStrand": "1.1 The Human Respiratory System"
    }
    // ...
  ],
  "images": [
    {
      "filePath": "/absolute/path/to/image_0001.png",
      "pageNumber": 3,
      "imageIndex": 0,
      "mimeType": "image/png",
      "widthPx": 640,
      "heightPx": 480,
      "fileSizeBytes": 45320,
      "sectionHeading": "1.1 The Human Respiratory System",
      "strand": "1.0 Breathing and Gaseous Exchange",
      "subStrand": "1.1 The Human Respiratory System"
    }
  ],
  "outputDir": "/tmp/graspd-docling-xyz123"
}
```

### Image Paths in Sidecars

When Colab generates the sidecar, image file paths will be Colab-absolute (e.g., `/content/drive/MyDrive/...`). Two options:

1. **Relative paths (recommended):** Colab notebook saves images to `<pdf_dir>/parsed_images/` and writes relative paths in the JSON. `pdfChunker.ts` resolves them against the PDF's directory.
2. **Base64 inline:** Colab embeds images as base64 strings directly in the JSON. Larger files but zero path issues.

---

## 5. What Else Colab Can Do (Advanced Enhancements)

### 5a. Local VLM Image Captioning on GPU

**Current problem:** Gemini free tier (15 RPM, 1500 RPD) is the second bottleneck.

**Colab solution:** Run an open-source VLM locally on the T4:

| Model | VRAM | Speed on T4 | Quality |
|---|---|---|---|
| **Florence-2-large** | ~4 GB | ~0.8s/image | Great for diagrams. Microsoft, Apache 2.0 |
| **LLaVA-1.5-7b** | ~14 GB | ~2s/image | Strong general captioning. Research license |
| **moondream2** | ~3.6 GB | ~0.5s/image | Tiny but decent. MIT license |
| **InternVL2-2B** | ~4 GB | ~1s/image | Best quality/size ratio. Apache 2.0 |

**Florence-2-large** is the sweet spot: fits easily on T4 alongside Docling, Apache-licensed, and specialised in document understanding (tables, diagrams, charts).

```python
# In Colab notebook — Cell 4: Batch caption images
from transformers import AutoProcessor, AutoModelForCausalLM
import torch

model = AutoModelForCausalLM.from_pretrained(
    "microsoft/Florence-2-large", torch_dtype=torch.float16
).cuda()
processor = AutoProcessor.from_pretrained("microsoft/Florence-2-large")

def caption_image(image_path):
    """~0.8s per image on T4 vs 45s+ retry loops with Gemini API."""
    image = Image.open(image_path)
    inputs = processor(
        text="<MORE_DETAILED_CAPTION>",
        images=image, return_tensors="pt"
    ).to("cuda", torch.float16)
    
    generated_ids = model.generate(**inputs, max_new_tokens=256)
    return processor.batch_decode(generated_ids, skip_special_tokens=True)[0]
```

**Impact:**
- Current: 100 images × 45s average = **75 minutes** (with retries)
- Colab T4: 100 images × 0.8s = **80 seconds** (93× faster, zero API cost)

The sidecar JSON would include pre-generated captions:
```jsonc
{
  "images": [
    {
      "filePath": "parsed_images/image_0001.png",
      "caption": "A labelled diagram showing the human respiratory system ...",
      "tags": ["diagram", "respiratory_system", "biology"],
      // ... other metadata
    }
  ]
}
```

Then `imageCaptioner.ts` can skip entirely when captions already exist in the sidecar.

### 5b. Better Chunking with GPU-Accelerated NLP

**Current:** Simple regex heading detection + token-budget sliding window.

**Colab enhancement:** Run a sentence-transformer model for **semantic chunking:**

```python
# Semantic boundary detection
from sentence_transformers import SentenceTransformer
import numpy as np

model = SentenceTransformer('all-MiniLM-L6-v2')  # 80MB, runs on T4

def find_semantic_breaks(sentences, threshold=0.3):
    """Split where topic shifts dramatically."""
    embeddings = model.encode(sentences, batch_size=64)  # GPU batched
    similarities = [
        np.dot(embeddings[i], embeddings[i+1])
        for i in range(len(embeddings) - 1)
    ]
    breaks = [i for i, sim in enumerate(similarities) if sim < threshold]
    return breaks
```

**Why this matters for quality:**
- Current regex chunker sometimes splits mid-explanation (token budget hit)
- Semantic chunking keeps conceptually related sentences together
- Better chunks → better embeddings → better retrieval → better AI answers

**Cost:** Adds ~2s per document on T4. Zero API cost — model is local.

### 5c. Chunk Quality Scoring (Pre-Embed Filter) 

Before embedding, score each chunk for information density. Drop junk:

```python
# In Colab, after chunking
def quality_score(chunk_text: str) -> float:
    """Heuristic quality score 0–1."""
    words = chunk_text.split()
    if len(words) < 10: return 0.1          # too short
    if len(set(words)) / len(words) < 0.3:  # repetitive
        return 0.2
    # Check for table-of-contents-like junk
    if chunk_text.count('...') > 3: return 0.15
    # Heading-only chunks
    if len(words) < 20 and chunk_text.isupper(): return 0.2
    return 1.0

# Drop chunks below 0.3 threshold before embedding
chunks = [c for c in chunks if quality_score(c["chunkText"]) >= 0.3]
```

**Impact:** 
- Reduces embedding token costs (fewer junk chunks sent to Cohere)
- Cleaner vector space = higher retrieval precision
- Typically drops 10–15% of chunks (TOC entries, page headers, empty sections)

### 5d. Table Extraction → Structured JSON

Docling detects tables but currently dumps them as pipe-delimited Markdown. On GPU:

```python
# Enhanced table extraction
for table_item in doc.tables:
    # Docling gives us structured table data on GPU
    table_df = table_item.export_to_dataframe()
    
    # Convert to a natural-language description for better embedding:
    # "This table shows crop yields: Maize 2.5 tonnes/acre in Kiambu, ..."
    table_narrative = narrate_table(table_df, section_context)
    
    chunks.append({
        "chunkType": "table",
        "chunkText": table_narrative,     # Embeds better than raw markdown table
        "structured": table_df.to_dict(), # Keep original for UI rendering
    })
```

Tables narrated as prose embed dramatically better than pipe-delimited markdown.

### 5e. Embedding on Colab (Eliminate Cohere Rate Limits)

Instead of calling the Cohere API (100K tokens/min cap), run an open-source embedding model locally on the T4:

| Model | Dims | VRAM | Speed (T4) | Kiswahili Quality |
|---|---|---|---|---|
| **multilingual-e5-large** | 1024 | ~2 GB | ~500 chunks/sec | ★★★★☆ |
| **bge-m3** | 1024 | ~2.3 GB | ~400 chunks/sec | ★★★★★ |
| **nomic-embed-text-v1.5** | 768 | ~1 GB | ~800 chunks/sec | ★★★☆☆ |
| Cohere API (current) | 1024 | N/A | ~50 chunks/12s | ★★★★★ |

**bge-m3** is the most interesting: same 1024-dim as Cohere, excellent multilingual (including Swahili/Kiswahili), MIT license, and would embed our entire 46-PDF corpus in **under 30 seconds** on T4.

**Trade-off:** Cohere's `embed-multilingual-v3.0` is still slightly better quality, especially for Kiswahili. But bge-m3 eliminates the API dependency entirely — no rate limits, no costs, no network failures.

**Recommendation:** Keep Cohere for production (quality > speed for student-facing retrieval). Use local bge-m3 on Colab only for rapid testing / re-indexing cycles.

---

## 6. Proposed Production Ingestion Flow

### Phase A — "Colab Parse Job" (Run when new PDFs arrive)

```
1. Upload new PDFs to Google Drive graspd_curriculumn_rag/ folder
2. Open graspd_parse_colab.ipynb in Colab
3. Select GPU runtime (T4 free / A100 pro)
4. Run All Cells:
   a. Mount Drive
   b. Install docling + torch (cached after first run)
   c. Scan for PDFs without .docling.json sidecars
   d. Parse each with Docling (GPU-accelerated)
   e. (Optional) Caption images with Florence-2
   f. (Optional) Semantic chunking quality pass
   g. Write .docling.json sidecars to Drive
5. Total time: ~10–15 min for 50 PDFs (free tier)
```

### Phase B — "Node Ingest Job" (Run on server / local)

```
1. Sync curriculum folder from Drive (or git pull)
   - Sidecars (.docling.json) come with the PDFs
2. pnpm ingest --grade=7
   a. pdfChunker.ts finds sidecars → instant JSON read (0s per file)
   b. embedder.ts → Cohere API (batched, rate-limited)
   c. qaGenerator.ts → Groq API (batched, rate-limited)
   d. Supabase pgvector writes
3. Total time: ~20–40 min for 50 PDFs (API rate limits dominate)
```

### Combined Timeline Comparison

| Step | Current (all CPU, all API) | With Colab |
|---|---|---|
| PDF Parse + OCR | 3–4 hours | **10 min** (Colab T4) |
| Image Captioning | ~75 min (Gemini API) | **80 sec** (Florence-2 on T4) |
| Embedding | ~30 min (Cohere API) | ~30 min (still API) or **30s** (local bge-m3) |
| QA Generation | ~30 min (Groq API) | ~30 min (still API) |
| **Total** | **~5–6 hours** | **~45 min** (API) or **~15 min** (all-Colab) |

---

## 7. Data Quality Enhancements Summary

| Enhancement | Where | Impact | Effort |
|---|---|---|---|
| **GPU-accelerated parsing** | Colab | 25× faster, same quality | Low (notebook + sidecar already built) |
| **Local VLM captioning** | Colab | No API limits, ~93× faster | Medium (add Florence-2 to notebook) |
| **Semantic chunking** | Colab | Better chunk boundaries → better retrieval | Medium (sentence-transformers) |
| **Chunk quality scoring** | Colab | Drop junk → cleaner vector space | Low (heuristic filter) |
| **Table narration** | Colab | Tables embed as prose → findable by search | Medium (narrate_table function) |
| **Local embeddings (bge-m3)** | Colab | No rate limits for dev/test cycles | Medium (schema stays 1024-dim) |
| **Dedup / near-dedup** | Node pipeline | Remove overlapping chunks across docs | Low (MinHash or embedding cosine) |
| **Metadata enrichment** | Both | Add KICD strand codes, learning outcomes | Medium (KICD mapping table) |

---

## 8. Security Considerations

| Concern | Mitigation |
|---|---|
| **API keys on Colab** | Never. Colab only runs parse_pdf.py (no API calls). Embedding/QA run locally or on the server. |
| **Student data on Colab** | Never. Colab only sees curriculum PDFs (public KICD documents), not student profiles. |
| **Colab notebook versioning** | Notebook checked into git. Secrets (if any) via Colab's built-in Secrets manager. |
| **Drive access scope** | Colab mounts only the `graspd_curriculumn_rag/` subfolder, not entire Drive. |
| **Session expiry** | Sidecar-based: if Colab disconnects mid-batch, already-parsed files have their sidecars. Resume naturally. |

---

## 9. Open Questions

1. **Drive sync method for production?** Manual download, `rclone`, or commit sidecars to git (they're ~50KB–500KB each, total ~20MB for 46 docs)?
2. **Run Colab on schedule?** Could use Colab's API or a GitHub Action that triggers a Colab notebook when new PDFs are pushed.
3. **Switch to bge-m3 embeddings permanently?** Would save ~$0/month (already free-tier Cohere) but eliminates the dependency. Quality difference is ~1–2% on Swahili benchmarks.
4. **KICD strand/sub-strand mapping table?** Currently extracted by regex from headings. A curated mapping CSV would catch parser misses and enable exact matching.
5. **Re-ranking layer?** After pgvector retrieval, run a Cohere rerank or cross-encoder to reorder results. Adds ~200ms latency but significant precision gains.

---

## 10. Next Steps (Ordered by Impact)

1. **[Now]** Create the Colab notebook (`graspd_parse_colab.ipynb`) — basic Docling parse + sidecar output
2. **[Now]** Run db:push to apply 1024-dim schema change
3. **[Now]** Test full pipeline: Colab parse → local `pnpm ingest --grade=7`
4. **[Soon]** Add Florence-2 captioning cell to notebook
5. **[Soon]** Add chunk quality scoring to `chunker.py`
6. **[Later]** Semantic chunking with sentence-transformers
7. **[Later]** Table narration for better table retrieval
8. **[Later]** Near-dedup pass across documents
