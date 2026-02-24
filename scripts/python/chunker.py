"""
chunker.py — Text chunking and image discovery utilities.

Pure-logic module with ZERO Docling dependency. Handles:
  - KICD heading detection (Markdown headings, numbered sections, ALL-CAPS)
  - Markdown → heading-based section splitting
  - Token-budgeted text chunking with sliding-window overlap
  - Extracted image discovery from a directory (with Pillow for dimensions)

Imported by parse_pdf.py. Can also be used standalone for testing.
"""

from __future__ import annotations

import os
import re
from pathlib import Path
from typing import Any

try:
    from PIL import Image as PILImage
except ImportError:
    PILImage = None  # type: ignore[misc, assignment]


# ── Config ────────────────────────────────────────────────────────────────────

MAX_TOKENS_PER_CHUNK = 400   # ~300 words, fits OpenAI embedding context
OVERLAP_TOKENS = 60          # sliding-window overlap between chunks

SUPPORTED_IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"}
MIME_MAP = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".bmp": "image/bmp",
}


# ── Token estimation ──────────────────────────────────────────────────────────


def estimate_tokens(text: str) -> int:
    """~1 token ≈ 4 chars (good enough for chunking, not billing)."""
    return max(1, len(text) // 4)


# ── Heading heuristics (KICD-aware) ──────────────────────────────────────────


_HEADING_RE = re.compile(
    r"^(?:#{1,4}\s|"                            # Markdown headings
    r"\d+\.\d+|"                                # KICD numbered: 1.0, 2.3
    r"(?:strand|sub[_\s-]?strand|topic):)",     # explicit labels
    re.IGNORECASE,
)

_ALL_CAPS_RE = re.compile(r"^[A-Z][A-Z\s&\-:]{3,79}$")


def is_heading(line: str) -> bool:
    """Detect if a line is a heading using KICD-aware heuristics."""
    t = line.strip()
    if _HEADING_RE.match(t):
        return True
    if _ALL_CAPS_RE.match(t) and len(t) > 4:
        return True
    return False


def strip_md_hashes(line: str) -> str:
    """Remove leading Markdown # characters."""
    return re.sub(r"^#{1,6}\s+", "", line).strip()


def update_heading_state(
    line: str, prev_strand: str | None, prev_sub: str | None
) -> tuple[str | None, str | None]:
    """
    Track strand/sub-strand hierarchy from KICD numbered headings.
      1.0 Something  → new strand, clear sub-strand
      1.3 Something  → keep strand, new sub-strand
    """
    t = strip_md_hashes(line).strip()
    if re.match(r"^(\d+)\.0\s+", t):
        return t, None
    if re.match(r"^(\d+)\.(\d+)\s+", t):
        return prev_strand, t
    return prev_strand, prev_sub


# ── Markdown → Sections ──────────────────────────────────────────────────────


def markdown_to_sections(markdown: str) -> tuple[list[dict[str, Any]], str | None, str | None]:
    """
    Split Markdown text into heading-based sections.

    Returns:
      (sections_list, last_strand, last_sub_strand)

    Each section dict has:
      heading, strand, subStrand, lines, imageRefs
    """
    lines = markdown.split("\n")
    img_md_re = re.compile(r"!\[([^\]]*)\]\(([^)]+)\)")

    sections: list[dict[str, Any]] = [
        {"heading": None, "strand": None, "subStrand": None, "lines": [], "imageRefs": []}
    ]
    strand: str | None = None
    sub_strand: str | None = None

    for line in lines:
        img_match = img_md_re.search(line)
        if img_match:
            sections[-1]["imageRefs"].append(
                {"alt": img_match.group(1), "refPath": img_match.group(2)}
            )
            continue

        if is_heading(line):
            strand, sub_strand = update_heading_state(line, strand, sub_strand)
            sections.append({
                "heading": strip_md_hashes(line),
                "strand": strand,
                "subStrand": sub_strand,
                "lines": [],
                "imageRefs": [],
            })
        else:
            sections[-1]["lines"].append(line)

    return sections, strand, sub_strand


# ── Text splitting ────────────────────────────────────────────────────────────


def split_by_token_budget(text: str, heading: str | None) -> list[dict[str, Any]]:
    """Split long text into ≤MAX_TOKENS_PER_CHUNK pieces with overlap."""
    words = text.split()
    if not words:
        return []

    chunks: list[dict[str, Any]] = []
    i = 0
    idx = 0

    while i < len(words):
        slice_words: list[str] = []
        tokens = 0

        while i < len(words) and tokens < MAX_TOKENS_PER_CHUNK:
            slice_words.append(words[i])
            tokens += estimate_tokens(words[i])
            i += 1

        chunks.append({
            "chunkIndex": idx,
            "chunkType": "text",
            "chunkText": " ".join(slice_words),
            "tokenCount": tokens,
            "sectionHeading": heading,
            "strand": None,
            "subStrand": None,
        })
        idx += 1

        overlap_words = OVERLAP_TOKENS // 5
        rollback = max(i - overlap_words, len(chunks))
        if rollback < len(words) - 1:
            i = rollback
        else:
            break

    return chunks


def sections_to_chunks(sections: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Convert heading-based sections into token-budgeted chunks."""
    text_chunks: list[dict[str, Any]] = []
    global_idx = 0

    for section in sections:
        body = " ".join(section["lines"]).strip()
        body = re.sub(r"\s+", " ", body)
        if not body:
            continue

        is_table = any(ln.strip().startswith("|") for ln in section["lines"])
        chunk_type = "table" if is_table else "text"
        token_count = estimate_tokens(body)

        if token_count <= MAX_TOKENS_PER_CHUNK:
            text_chunks.append({
                "chunkIndex": global_idx,
                "chunkType": chunk_type,
                "chunkText": body,
                "tokenCount": token_count,
                "sectionHeading": section["heading"],
                "strand": section["strand"],
                "subStrand": section["subStrand"],
            })
            global_idx += 1
        else:
            subs = split_by_token_budget(body, section["heading"])
            for sub in subs:
                sub["chunkIndex"] = global_idx
                sub["chunkType"] = chunk_type
                sub["strand"] = section["strand"]
                sub["subStrand"] = section["subStrand"]
                text_chunks.append(sub)
                global_idx += 1

    return text_chunks


# ── Image discovery ───────────────────────────────────────────────────────────


def discover_images(
    images_dir: Path,
    strand: str | None,
    sub_strand: str | None,
    section_heading: str | None,
) -> list[dict[str, Any]]:
    """Scan a directory for image files and return metadata dicts."""
    images: list[dict[str, Any]] = []
    if not images_dir.is_dir():
        return images

    for idx, file in enumerate(sorted(images_dir.iterdir())):
        ext = file.suffix.lower()
        if ext not in SUPPORTED_IMAGE_EXTS:
            continue

        stat = file.stat()

        page_match = re.search(r"page[_-]?(\d+)", file.name, re.IGNORECASE)
        page_number = int(page_match.group(1)) if page_match else None

        width_px = None
        height_px = None
        if PILImage is not None:
            try:
                with PILImage.open(file) as img:
                    width_px, height_px = img.size
            except Exception:
                pass

        images.append({
            "filePath": str(file.resolve()),
            "pageNumber": page_number,
            "imageIndex": idx,
            "mimeType": MIME_MAP.get(ext, "image/png"),
            "widthPx": width_px,
            "heightPx": height_px,
            "fileSizeBytes": stat.st_size,
            "sectionHeading": section_heading,
            "strand": strand,
            "subStrand": sub_strand,
        })

    return images


def enrich_images_from_sections(
    images: list[dict[str, Any]],
    sections: list[dict[str, Any]],
) -> None:
    """Cross-reference inline Markdown image refs with discovered images to add heading context."""
    for section in sections:
        for ref in section["imageRefs"]:
            ref_basename = os.path.basename(ref["refPath"])
            for img in images:
                if os.path.basename(img["filePath"]) == ref_basename:
                    img["sectionHeading"] = section["heading"] or img["sectionHeading"]
                    img["strand"] = section["strand"] or img["strand"]
                    img["subStrand"] = section["subStrand"] or img["subStrand"]
