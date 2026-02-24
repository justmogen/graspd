#!/usr/bin/env python3
"""
parse_pdf.py — Docling-based PDF parser for the Graspd RAG pipeline.

Takes a single PDF file path as argument, outputs structured JSON to stdout.
Called from Node.js (pdfChunker.ts) as a subprocess.

This file handles ONLY:
  - Docling PDF conversion (deep-learning layout model)
  - Image extraction from the document
  - Delegating text chunking to chunker.py

chunker.py handles ALL text logic (headings, splitting, image discovery).

Install:  pip install -r requirements.txt
Usage:    python3 parse_pdf.py /path/to/file.pdf [--output-dir /tmp/graspd-xyz]
"""

from __future__ import annotations

import json
import sys
import tempfile
import argparse
from pathlib import Path
from typing import Any

# ── Docling imports (fail gracefully) ─────────────────────────────────────────

try:
    from docling.document_converter import DocumentConverter, PdfFormatOption
    from docling.datamodel.base_models import InputFormat
    from docling.datamodel.pipeline_options import PdfPipelineOptions
except ImportError:
    print(
        json.dumps({"error": "docling not installed. Run: pip install -r requirements.txt"}),
        file=sys.stdout,
    )
    sys.exit(1)

# ── Local imports ─────────────────────────────────────────────────────────────

from chunker import (
    markdown_to_sections,
    sections_to_chunks,
    discover_images,
    enrich_images_from_sections,
)


# ── Main ──────────────────────────────────────────────────────────────────────


def parse_pdf(pdf_path: str, output_dir: str | None = None) -> dict[str, Any]:
    """
    Parse a PDF with Docling → text chunks + image metadata.

    Returns JSON-serialisable dict:
      { "textChunks": [...], "images": [...], "outputDir": "/tmp/..." }
    """
    pdf = Path(pdf_path).resolve()
    if not pdf.is_file():
        return {"error": f"File not found: {pdf_path}"}

    out_dir = Path(output_dir) if output_dir else Path(tempfile.mkdtemp(prefix="graspd-docling-"))
    out_dir.mkdir(parents=True, exist_ok=True)

    # ── 1. Docling: PDF → document model ──────────────────────────────────
    pipeline_options = PdfPipelineOptions()
    pipeline_options.images_scale = 2.0
    pipeline_options.generate_page_images = False
    pipeline_options.generate_picture_images = True

    converter = DocumentConverter(
        format_options={
            InputFormat.PDF: PdfFormatOption(pipeline_options=pipeline_options),
        }
    )

    result = converter.convert(str(pdf))
    doc = result.document

    # ── 2. Export Markdown ────────────────────────────────────────────────
    markdown = doc.export_to_markdown()
    (out_dir / f"{pdf.stem}.md").write_text(markdown, encoding="utf-8")

    # ── 3. Extract images from Docling's picture items ───────────────────
    images_dir = out_dir / "images"
    images_dir.mkdir(exist_ok=True)

    for item_idx, item in enumerate(doc.pictures):
        try:
            pil_image = item.get_image(doc)
            if pil_image is None:
                continue
            img_path = images_dir / f"image_{item_idx:04d}.png"
            pil_image.save(str(img_path), format="PNG")
        except Exception as exc:
            print(f"[parse_pdf] WARN: image {item_idx}: {exc}", file=sys.stderr)

    # ── 4. Chunk text (delegated to chunker.py) ──────────────────────────
    sections, strand, sub_strand = markdown_to_sections(markdown)
    text_chunks = sections_to_chunks(sections)

    # ── 5. Discover + enrich images ──────────────────────────────────────
    section_heading = sub_strand or strand or None
    images = discover_images(images_dir, strand, sub_strand, section_heading)
    enrich_images_from_sections(images, sections)

    return {
        "textChunks": text_chunks,
        "images": images,
        "outputDir": str(out_dir),
    }


# ── CLI entry ─────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Parse a PDF using Docling → JSON.")
    parser.add_argument("pdf_path", help="Path to the PDF file")
    parser.add_argument("--output-dir", default=None, help="Output directory (default: auto temp)")
    args = parser.parse_args()

    result = parse_pdf(args.pdf_path, args.output_dir)
    json.dump(result, sys.stdout, indent=2, ensure_ascii=False)
