# AI and Retrieval Reference

## Scope

Use this reference for prompts, model provider setup, retrieval flow, embeddings, and RAG-related changes.

## Core Rules

- Keep provider and model wiring in platform capabilities.
- Keep retrieval mechanics in platform retrieval modules.
- Keep curriculum policy and domain behavior in domain modules.
- Keep prompts scoped by capability and use case, not by feature folder.
- Preserve Socratic tutoring policy and avoid direct answer leakage when guided mode is active.

## Target Structure

- `src/platform/ai`
- `src/platform/retrieval`
- `src/platform/embeddings`
- `src/platform/storage`
- `src/platform/db`
- `src/domains/tutoring`
- `src/domains/curriculum`

## Production Checks

- Retrieval quality regression checks are in place for major changes.
- Prompt changes are tested for safe behavior and mode fidelity.
- Domain services depend on platform interfaces, not direct feature internals.
