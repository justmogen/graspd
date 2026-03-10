# PDF Authoring Guide for Graspd Curriculum Ingestion

**Date:** March 8, 2026  
**Audience:** Anyone writing or restructuring curriculum notes for upload  
**Status:** Authoritative spec — follow exactly for clean ingestion

---

## 1. Why Structure Matters — What the Pipeline Actually Does

Before the rules, understand _why_ they matter. When a PDF is uploaded:

```
PDF
  └─→ LlamaParse (agentic tier)
        └─→ Markdown string
              └─→ toChunks() — splits on # / ## / ### headings
                    └─→ Each chunk gets: strand, subStrand, sectionHeading
                          └─→ embedder.ts builds contextual prefix
                                └─→ Cohere vector (1024-dim) stored in DB
                                      └─→ syntheticQaPairs generated per chunk
```

**The heading level you use in the PDF directly becomes a database column.**

```
#   Numbers and Algebra      →  curriculum_chunks.strand     = "Numbers and Algebra"
##  Prime Numbers             →  curriculum_chunks.sub_strand = "Prime Numbers"
    [body text]               →  curriculum_chunks.chunk_text = "..."
```

The left sidebar tree on the tutoring page is built **entirely from distinct (strand, subStrand) pairs** in the database. There is no hardcoded topic list. If your PDF has messy headings, the sidebar shows garbage. If the heading text changes between documents (e.g. "Prime Numbers" in one file, "Prime numbers" in another), they appear as two separate sub-strands.

---

## 2. The Heading Hierarchy — Non-Negotiable

| Heading level | What it maps to           | Example                         | Rule                                                                     |
| ------------- | ------------------------- | ------------------------------- | ------------------------------------------------------------------------ |
| `#` (H1)      | **Strand**                | `# Numbers and Algebra`         | Becomes `strand` column. No document title — start directly with strands |
| `##` (H2)     | **Sub-strand**            | `## Prime Numbers`              | Becomes `sub_strand` column                                              |
| `###` (H3)    | Section within sub-strand | `### The Sieve of Eratosthenes` | Becomes `section_heading`, inherits strand + subStrand                   |
| `####` (H4)   | Deep section              | `#### Method 1: Factor Tree`    | Also `section_heading`, further nesting                                  |
| body text     | Chunk content             | paragraphs, bullets, tables     | Goes into `chunk_text`                                                   |

**Never put a document title at `#`. Start the file directly with the first strand heading.**  
Grade and subject are already set by the filename — no need to repeat them in a title.

The chunker code that determines this is exact:

```typescript
if (level === 1) {
  // #
  strand = heading; // This is a Strand
  subStrand = null;
} else if (level === 2) {
  // ##
  subStrand = heading; // This is a Sub-Strand
}
// level 3/4 → sectionHeading only, strand/subStrand inherited
```

---

## 3. Filename Convention

The admin upload route reads metadata from the filename using `pathParser.ts`. Filename must follow:

```
[grade]_[subject]_[content_type]_[optional_term].pdf
```

Examples:

```
7_mathematics_notes_term1.pdf
7_mathematics_curriculum_design.pdf
8_integrated_science_notes_term2.pdf
9_english_knec_exam_2024.pdf
4_social_studies_notes.pdf
```

**Grade:** integer 4–12  
**Subject:** must match exactly one of the enum values:

```
mathematics | english | kiswahili | integrated_science | social_studies
agriculture_and_nutrition | creative_arts_and_sports | pre_technical_studies
cre | ire | hre | general
```

**Content type:** one of:

```
notes | curriculum_design | scheme_of_work | lesson_plan | knec_exam | knec_scoring_guide
```

The retrieval system uses content type for **bucket weighting**. Notes get 4 chunks by default, curriculum_design gets 2, knec_exam gets 3. This means for day-to-day tutoring, `notes` files are the most important to get right.

---

## 4. Complete PDF Template

Below is the exact structure a PDF should follow, shown as Markdown (which is what LlamaParse will produce from a well-structured PDF).

```markdown
# Numbers and Algebra

## Factors and Multiples

A **factor** of a number is a whole number that divides it exactly, leaving no remainder.

For example, the factors of 12 are: 1, 2, 3, 4, 6, and 12.

**Finding factors systematically:**

To find all factors of 36:

- Start at 1: 1 × 36 = 36 ✓
- 2 × 18 = 36 ✓
- 3 × 12 = 36 ✓
- 4 × 9 = 36 ✓
- 5 × — does not divide evenly ✗
- 6 × 6 = 36 ✓
- Stop here — we've reached the square root of 36

So the factors of 36 are: 1, 2, 3, 4, 6, 9, 12, 18, 36.

**Multiples** are what you get when you multiply a number by the counting numbers.

Multiples of 4: 4, 8, 12, 16, 20, 24, ...

#### Common Factors

The **common factors** of two numbers are factors that both share.

Common factors of 12 and 18:

- Factors of 12: 1, 2, 3, 4, 6, 12
- Factors of 18: 1, 2, 3, 6, 9, 18
- Common factors: 1, 2, 3, 6

The **Highest Common Factor (HCF)** is the largest of the common factors. HCF(12, 18) = 6.

#### Common Multiples and LCM

The **Least Common Multiple (LCM)** of two numbers is the smallest number that is a multiple of both.

LCM(4, 6):

- Multiples of 4: 4, 8, **12**, 16, 20, ...
- Multiples of 6: 6, **12**, 18, 24, ...
- LCM(4, 6) = 12

---

## Prime Numbers and Composite Numbers

A **prime number** is a natural number greater than 1 that has exactly two factors: 1 and itself.

Examples of primes: 2, 3, 5, 7, 11, 13, 17, 19, 23, ...

**Key facts to remember:**

- 1 is neither prime nor composite
- 2 is the only even prime number
- All even numbers greater than 2 are composite

### The Sieve of Eratosthenes

The Sieve of Eratosthenes is a systematic method to find all prime numbers up to a given limit.

**Steps to find all primes up to 50:**

1. Write all numbers from 2 to 50
2. Circle 2 (first prime), then cross out all multiples of 2
3. Circle 3 (next uncrossed), cross out all multiples of 3
4. Continue until you have processed all numbers up to √50 ≈ 7
5. All circled and uncrossed numbers are prime

Primes up to 50: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47

### Prime Factorization

**Prime factorization** expresses a number as a product of prime factors.

Method — Factor Tree:
```

        72
       /    \
      8      9
     / \    / \
    4   2  3   3

/ \
 2 2

```

72 = 2 × 2 × 2 × 3 × 3 = 2³ × 3²

**Using prime factorization to find HCF and LCM:**

HCF(72, 48):
- 72 = 2³ × 3²
- 48 = 2⁴ × 3
- HCF = 2³ × 3 = 24

LCM(72, 48):
- LCM = 2⁴ × 3² = 144

---

## Fractions

A **fraction** represents a part of a whole. It is written as $\frac{a}{b}$ where:
- $a$ is the **numerator** (how many parts)
- $b$ is the **denominator** (total equal parts)

...

---

# Geometry

## Angles and Their Properties

An **angle** is formed when two rays meet at a common point called the **vertex**.

**Types of angles:**

| Type | Measure | Example |
|---|---|---|
| Acute | Less than 90° | Corner of a door slightly open |
| Right | Exactly 90° | Corner of a textbook |
| Obtuse | Between 90° and 180° | An open book lying flat |
| Straight | Exactly 180° | A straight road |
| Reflex | Between 180° and 360° | — |

### Measuring Angles with a Protractor

1. Place the centre of the protractor on the vertex of the angle
2. Align one ray with the 0° line on the protractor
3. Read the scale where the second ray crosses

**Tips for accuracy:**
- Always check whether the angle is acute or obtuse before reading — this tells you which scale to use
- If the lines are too short, extend them before measuring

...

---

# Measurement

## Length and Perimeter

...

```

---

## 5. How This Maps to the Database

When the above Markdown is chunked, here is exactly what rows are created:

| strand              | sub_strand                          | section_heading                     | chunk_text (abbreviated)               |
| ------------------- | ----------------------------------- | ----------------------------------- | -------------------------------------- |
| Numbers and Algebra | Factors and Multiples               | Factors and Multiples               | "A factor of a number is..."           |
| Numbers and Algebra | Factors and Multiples               | Common Factors                      | "The common factors of two numbers..." |
| Numbers and Algebra | Factors and Multiples               | Common Multiples and LCM            | "The LCM of two numbers is..."         |
| Numbers and Algebra | Prime Numbers and Composite Numbers | Prime Numbers and Composite Numbers | "A prime number is..."                 |
| Numbers and Algebra | Prime Numbers and Composite Numbers | The Sieve of Eratosthenes           | "The Sieve of Eratosthenes is..."      |
| Numbers and Algebra | Prime Numbers and Composite Numbers | Prime Factorization                 | "Prime factorization expresses..."     |
| Numbers and Algebra | Fractions                           | Fractions                           | "A fraction represents..."             |
| Geometry            | Angles and Their Properties         | Angles and Their Properties         | "An angle is formed..."                |
| Geometry            | Angles and Their Properties         | Measuring Angles with a Protractor  | "Place the centre of..."               |

**The topics sidebar turns this into:**

```
Mathematics — Grade 7
  ▼ Numbers and Algebra
      • Factors and Multiples
      • Prime Numbers and Composite Numbers
      • Fractions
  ▶ Geometry
  ▶ Measurement
```

The **exact heading text** becomes the label. "Numbers and Algebra" and "Numbers & Algebra" are different strands. Capitalisation is preserved. Be consistent across all PDFs for the same grade/subject.

---

## 6. The Embedding Prefix — Why Content Quality Matters

Before embedding, each chunk gets this prefix prepended (not stored, but used for the vector):

```
Grade 7 | Mathematics | Notes | Term 1
Strand: Numbers and Algebra
Sub-strand: Prime Numbers and Composite Numbers
---

[your chunk text here]
```

This means the vector encodes BOTH the curriculum context AND the content. A query like "what is a prime number?" will match this chunk well because the embedding captures the full semantic context. But if your heading is `### Topic 3` or `### Page 12`, the embedding prefix becomes:

```
Grade 7 | Mathematics | Notes
Strand: Topic 3
Sub-strand: Page 12
---
```

And now the retrieval is broken — the vector does not know this is about prime numbers, and the sidebar shows "Topic 3" instead of "Prime Numbers and Composite Numbers."

---

## 7. The QA Generator — What Content Triggers Good Questions

The QA generator runs on every chunk and produces 3 QA pairs per chunk. For Grade 7, it targets **Bloom's Level 2 (Understand) and Level 3 (Apply) and Level 4 (Analyze)**.

What produces good QA pairs:

**Good chunk content (generates useful questions):**

```
Prime factorization expresses a number as a product of prime factors.
72 = 2³ × 3²
48 = 2⁴ × 3
HCF(72, 48) = 2³ × 3 = 24
LCM(72, 48) = 2⁴ × 3² = 144
```

The AI can generate: _"How would you find the LCM of 36 and 48 using prime factorization?"_ (Apply, Level 3)

**Bad chunk content (generates useless questions):**

```
See Figure 3.2 on page 47.
Refer to the previous section.
Activity: Complete the worksheet provided.
```

The AI generates: _"What does Figure 3.2 show?"_ — which is unanswerable from the text.

### Content rules for good QA generation

1. **Never reference page numbers or figures by number** — "See page 47" means nothing to the AI
2. **Include the actual content, not a pointer to it** — if a diagram is essential, describe it in text below it
3. **Write self-contained paragraphs** — each `###` section should make sense without reading the rest of the document
4. **Include worked examples** — these produce the best Apply-level questions
5. **Define every term the first time it appears** — the AI uses definitions to generate "Understand" questions

---

## 8. Content Types and When to Use Each

### `notes` — The primary content type for tutoring

This is what students learn from. The AI tutoring assistant weights notes chunks highest (4 chunks per retrieval). This should be your most detailed content.

Structure for notes:

- `##` Strand name (as per official CBC curriculum design)
- `###` Sub-strand name (as per official CBC curriculum design)
- Under each `###`: definition → concept explanation → worked example(s) → connection to real life
- Tables for comparisons (e.g. types of angles)
- Bullet lists for properties or steps
- Avoid activities and worksheets — describe the knowledge, not the activity

### `curriculum_design` — Official KICD syllabus anchors

This is the official curriculum documents from KICD. It gives the AI the authoritative syllabus structure. The retrieval system uses it at lower weight (2 chunks) as a grounding anchor. You can upload these without modification — they don't need to follow the strict heading structure as tightly, but the cleaner the better.

If you're creating your own `curriculum_design` document, structure it as:

```markdown
# Numbers and Algebra

## Factors and Multiples

**Strand:** Numbers and Algebra  
**Sub-strand:** Factors and Multiples  
**Grade:** 7  
**Suggested Lessons:** 4

**Learning Outcomes:**
By the end of this sub-strand, the learner should be able to:

- Find factors and multiples of whole numbers
- Determine HCF and LCM using prime factorization
- Apply HCF and LCM to real-life problems

**CBC Core Competencies Addressed:**

- Mathematical thinking and problem solving
- Communication and collaboration (peer working on factor trees)

**Values:**

- Respect (working in groups)
- Responsibility (completing own work)

**Links to other strands:** Algebra (expressions involving factors), Fractions (simplifying)
```

### `knec_exam` — Past papers

Use these for exam-practice queries. Keep them as-is after LlamaParse conversion. The retriever weights these at 3 chunks and uses them specifically when the query is classified as `exam_practice` intent.

Do NOT mix `notes` and `knec_exam` content in the same PDF.

### `scheme_of_work` — For future teacher features

Low weight (1 chunk). Upload as-is. Not currently used by the student tutor.

---

## 9. Strand and Sub-Strand Naming — The Official CBC Reference

Use **exactly** these names. Inconsistency between PDFs creates duplicate entries in the sidebar.

### Grade 7 Mathematics

```
# Numbers and Algebra
  ## Factors and Multiples
  ## Prime Numbers and Composite Numbers
  ## Integers
  ## Fractions
  ## Decimals and Percentages
  ## Algebraic Expressions
  ## Linear Equations and Inequalities

# Geometry
  ## Lines and Angles
  ## Triangles and Their Properties
  ## Quadrilaterals
  ## Circles

# Measurement
  ## Length, Perimeter and Area
  ## Area of Polygons
  ## Surface Area of Solids
  ## Volume of Solids
  ## Money and Financial Mathematics
  ## Time

# Data Handling and Probability
  ## Collection and Representation of Data
  ## Measures of Central Tendency
  ## Probability
```

### Grade 7 Agriculture and Nutrition (CBC example)

```
# Conservation of Resources
  ## Controlling Soil Pollution
  ## Conserving Water Resources
  ## Conservation of Forests

# Food Production and Nutrition
  ## Types of Food Nutrients
  ## Food Sources in Kenya
  ## Balanced Diet

# Crop Production
  ## Soil Preparation
  ## Planting
  ## Crop Maintenance
```

### Grade 8 Mathematics (example)

```
# Numbers and Algebra
  ## Squares, Square Roots, Cubes, Cube Roots
  ## Rational and Irrational Numbers
  ## Matrices
  ## Algebraic Expressions (Advanced)
  ## Simultaneous Equations
  ## Quadratic Expressions

# Geometry
  ## Similarity and Congruence
  ## Pythagoras Theorem
  ## Trigonometric Ratios
  ## Three-Dimensional Objects

# Measurement
  ## Mass
  ## Length and Area (Advanced)
  ## Volume and Capacity
```

---

## 10. Common Mistakes to Avoid

### ❌ Using numbered headings

```markdown
# STRAND 1.0: CONSERVATION OF RESOURCES ← Bad: strand stored as "STRAND 1.0: CONSERVATION..."

## Sub-Strand: 1.1 Controlling Soil Pollution (7 lessons) ← Bad
```

```markdown
# Conservation of Resources ← Good: clean strand name

## Controlling Soil Pollution ← Good: clean sub-strand name
```

### ❌ Putting content under `#` (strand level)

```markdown
# Numbers and Algebra

A strand is a major learning area that encompasses...
[...300 words...]

## Factors and Multiples
```

The 300 words under `#` get chunked with `strand="Numbers and Algebra"` but `subStrand=null`. The topics API filters out chunks where subStrand is null. So that content is **never shown in the sidebar and gets down-weighted in retrieval**. Always put content under `##` or deeper.

**Exception:** A brief strand introduction (2–3 sentences) under `#` is acceptable and desirable — it will populate the Strand Overview panel in the tutoring UI. But the detailed content must go under `##`.

### ❌ Inconsistent heading text across PDFs

If you upload two PDFs for Grade 7 Mathematics:

```
File 1: ### Prime Numbers           →  subStrand = "Prime Numbers"
File 2: ### Prime Numbers and Composites →  subStrand = "Prime Numbers and Composites"
```

The sidebar will show both as separate sub-strands, with split retrieval context.

**Fix:** Use a heading reference list (Section 9 above) and copy-paste heading text.

### ❌ Referencing external resources

```markdown
See the diagram on page 23 of the KIE textbook.
Complete Activity 3.4 in your exercise book.
Watch the video at [link].
```

These produce zero-value chunks. The QA generator produces questions like "What is on page 23?" — unanswerable. Replace with the actual content.

### ❌ One giant PDF for all grades

Do NOT create `mathematics_all_grades_notes.pdf`. The metadata at upload time sets a single `grade` for the entire document. All chunks from that document get that grade. Create separate PDFs per grade.

### ❌ Scanned images of handwritten notes

LlamaParse handles printed text well. Handwriting OCR is unreliable. If the source is handwritten, type it out properly.

---

## 11. Images in PDFs

The pipeline extracts images and sends them to a Vision Language Model for captioning. The caption becomes the chunk text for that image chunk, and it is embedded like any other chunk.

For images to be useful:

1. **Diagrams must have labels in the image itself** — "angle ABC = 45°" written in the diagram, not just in the text below it
2. **Include a text description below every important diagram** — the VLM caption is a guess; your text description is authoritative
3. **Tables are better in HTML/Markdown table format than as images** — LlamaParse converts proper PDF tables to Markdown tables; an embedded _image_ of a table will be captioned but not as accurately indexed

Example of good image+text combo:

```markdown
#### Types of Triangles

[Diagram showing: equilateral triangle with 3 equal sides labeled 5cm each;
isosceles triangle with 2 sides labeled 7cm and base 4cm;
scalene triangle with sides labeled 3cm, 5cm, 7cm]

**Equilateral triangle:** All three sides are equal. All angles are 60°.

**Isosceles triangle:** Two sides of equal length. The two base angles are equal.

**Scalene triangle:** All three sides are different lengths. All angles are different.
```

---

## 12. Quick Validation Checklist

Before uploading, verify:

- [ ] Filename matches `[grade]_[subject]_[content_type]_[term].pdf`
- [ ] Document begins with a single `#` title
- [ ] Every strand is `##` and matches the official CBC strand name exactly
- [ ] Every sub-strand is `###` and matches the official CBC sub-strand name exactly
- [ ] No content lives directly under `##` except a 1–3 sentence strand intro
- [ ] All content is self-contained (no "see page X" or "refer to figure Y")
- [ ] No numbered heading prefixes ("2.1", "3.2.4", etc.)
- [ ] One grade per PDF
- [ ] One subject per PDF
- [ ] Worked examples are complete (not abbreviated)
- [ ] Tables are in Markdown table format, not images
- [ ] Important diagrams have text descriptions below them

---

## 13. PDF Authoring Tools

**Recommended workflow for writing notes:**

1. Write in Markdown first (VS Code, Obsidian, Notion) — this gives you perfect heading control
2. Convert to PDF using **Pandoc** (`pandoc notes.md -o output.pdf`) or a Markdown-to-PDF tool
3. The resulting PDF, when sent through LlamaParse, should reproduce almost exactly what you wrote

**Why not Word/Google Docs?**

Microsoft Word and Google Docs handle headings differently depending on whether you used proper Heading Styles (H1/H2/H3) or just made text bold/large. LlamaParse maps PDF heading fonts to Markdown by detecting font size and weight — if you used bold-but-same-font instead of Word's built-in Heading 2 style, it may produce `##` incorrectly or flat body text.

**If using Word or Google Docs:**

- Use the built-in Heading 1 / Heading 2 / Heading 3 paragraph styles — NOT bold
- Export as PDF using "Save As PDF" — NOT as printed PDF from a printer
- Verify the PDF with a PDF reader that shows the document outline/bookmarks — if headings appear in the outline panel, LlamaParse will detect them correctly

**If using LaTeX:**

- Use `\section{}` → `##`, `\subsection{}` → `###`, `\subsubsection{}` → `####`
- This gives the cleanest LlamaParse output because LaTeX PDFs have perfect structure metadata

---

## 14. Appendix — Retrieval Path for a Student Query

So you understand how a well-structured PDF becomes a perfect RAG response:

**Student (Grade 7, Mathematics) asks:** _"How do I find the LCM of two numbers?"_

**Step 1 — Embed query:**

```
"How do I find the LCM of two numbers?"  →  1024-dim vector
```

**Step 2 — Retrieve (filtered immediately, before any comparison):**

```sql
WHERE grade = 7
  AND subject = 'mathematics'
  AND content_type IN ('notes', 'curriculum_design', 'knec_exam', ...)
```

This reduces the search space from the full database to only Grade 7 Mathematics chunks.

**Step 3 — Hybrid search on filtered candidates:**

- Vector: cosine similarity to the query embedding
- BM25/FTS: keyword match on "LCM", "least common multiple"
- Both results merged via RRF, top 20 candidates

**Step 4 — Cohere Rerank:**
Top 20 → re-ranked by relevance → top 6 selected

**Step 5 — Context injected into LLM prompt:**

```
### Notes
[Numbers and Algebra | Factors and Multiples]
A factor of a number is a whole number that divides it exactly...
The Least Common Multiple (LCM) of two numbers is the smallest
number that is a multiple of both.

LCM(4, 6):
- Multiples of 4: 4, 8, 12, 16, 20, ...
- Multiples of 6: 6, 12, 18, 24, ...
- LCM(4, 6) = 12

[Numbers and Algebra | Prime Numbers and Composite Numbers]
Using prime factorization to find LCM:
LCM(72, 48) = 2⁴ × 3² = 144
```

**Step 6 — Socratic response:**
The AI doesn't say "LCM = multiply the numbers and divide by HCF." It asks: "Let's think about multiples first. Can you list the first 6 multiples of 4?" — and guides the student from there, using the retrieved content as the authoritative source.

**The quality of Step 5 is entirely determined by how well you wrote your PDF.**
