# Ingest Curriculum SOP

## Goal

Ingest curriculum content into retrieval pipelines with policy-safe transformations.

## Steps

- Validate source legality and ingestion eligibility.
- Normalize metadata and grade mappings.
- Chunk content with curriculum-aware segmentation policy.
- Run embedding generation and storage writes.
- Verify retrieval quality on representative sample prompts.

## Safety Controls

- Reject unknown or untrusted source formats.
- Preserve traceable source metadata.
- Keep ingestion logs without sensitive student data.
