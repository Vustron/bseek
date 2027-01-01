# bseek

**WizTree-speed disk & file-type indexing + zero-duplicate hybrid code/doc search for LLM agents, written in [Blood](https://github.com/anomalyco/blood).**

`bseek` gives coding and desktop LLM agents a sub-10ms structural map of local workspaces and drives without bloating disk space or burning context windows.

## Architecture Highlights

- **3-Tier Progressive Indexing:**
  - **Tier 0 (Sub-second Metadata):** Contiguous 36-byte parent-pointer `FileNode` arena (`.bseek/meta.mmap`) + Roaring Bitmap file-type masks.
  - **Tier 1 (Zero-Duplicate Lexical):** Contentless `bsqlite` FTS5 (`content=''`, `contentless_delete=1`) + 16-byte AST `ChunkSpan` pointers read live via `pread()`.
  - **Tier 2 (Quantized Semantic):** Background static/ONNX embeddings quantized with 1-bit RaBitQ / Int8 and fused with BM25 via Reciprocal Rank Fusion (`k = 60`).
- **Token-Lean MCP Server (`TOON` + Progressive Spans):** Emits compact pipe-delimited `TOON` rows (`id|rel_path:lines|kind|symbol|score`), enforces `max_tokens` budgets, and replaces unchanged in-context chunks with `[UNCHANGED]`.

## Quick Start

Requires [Blood](https://blood-lang.org) (`v0.0.29`+):

```bash
blood test
blood check && blood lint
blood build bseek.main -o bseek

./bseek -m scan -p .
./bseek -m q -p . -t 650 "verify_token"
