# bseek

**Zero-duplicate, sub-second hybrid code & document search for LLM agents — written in [Blood](https://blood-lang.org).**

`bseek` gives coding agents and developers a WizTree-style directory map, exact symbol/caller graph, early-stop grep, and hybrid BM25 + 1-bit RaBitQ semantic search over single repositories or federated multi-repo workspaces — without duplicating source text into the index or blowing up context windows.

---

## Architecture

`bseek` stores a compact, atomically persisted `.bseek/` index per repository (no raw source code is stored in SQLite or binary slabs):

| Artifact | Magic / Format | Size / Record | Role |
| :--- | :--- | :--- | :--- |
| `.bseek/meta.bin` | `BSK1` | 36 B/node | Contiguous parent-pointer `FileArena` with rolled-up directory sizes and nanosecond `mtime` |
| `.bseek/bitmaps.bin` | `BSB1` | 64-bit bitset | Extension-bucket pre-filter masks (`code`, `web`, `docs`, `cfg`, `media`, `bin`) |
| `.bseek/chunks.bin` | `BSC2` | 32 B/chunk | Structural `ChunkSpan` byte/line pointers + 64-bit `body_hash` for `pread` integrity checks |
| `.bseek/manifest.bin` | `BSM1` | 28 B/file | `O(N)` `HashSlotMap` incremental diff manifest (clean checks skip decoding vectors) |
| `.bseek/lexical.sqlite` | SQLite FTS5 | Contentless | `content=''`, `contentless_delete=1`, symbol-boosted BM25 (`8.0` / `1.0`), transactional 1,000-row batches |
| `.bseek/vectors.b1` | `BSQ1` | 80 B/chunk | In-RAM 1-bit RaBitQ screening codes (Rademacher + 512-pt FWHT, 4-bit asymmetric query × 1-bit doc) |
| `.bseek/vectors.i8` | `BSV1` | 520 B/chunk | Disk-resident 512-dim Int8 vectors reranked via single-fd positional `pread` (`Fs.read_exact_at`) |
| `.bseek/embed.json` & `dense.jsonl` | JSON / JSONL | Optional | In-binary HTTP dense embedding config & sidecar cache (Ollama / OpenAI-compatible endpoints) |
| `.bseek-workspace.json` | JSON | Optional | Federated multi-repo shard registry routing scoped handles (`alias:cN`) across independent `.bseek/` indexes |

### Key Design Properties

- **Positional `pread` + Integrity Verification:** `bseek_span` and CLI `-m span` verify nanosecond `mtime`, file size, leading/trailing `\n` boundaries, line counts, and 64-bit `body_hash`. Files `<= 64 KiB` run full prefix line verification; files `> 64 KiB` (up to `16 MiB`) read only the exact slice via `std.sys.Fs.read_exact_at`.
- **Two-Stage Semantic Retrieval (8× Less RAM):** `McpSession` keeps only `meta.bin`, `bitmaps.bin`, `chunks.bin`, and `vectors.b1` (~80 B/chunk) resident in RAM (~4 MB total for ~29k chunks, ~14 MB at 100k chunks). Stage 1 shortlists top candidates via SWAR `popcount64`; Stage 2 reads only the shortlisted 512-byte Int8 rows from `vectors.i8` via `pread` for exact cosine scoring and Reciprocal Rank Fusion (`k = 60`).
- **Polyglot & UTF-8 Safe:** Structural AST/syntax chunking across Blood, PHP (classes, methods, routes, `::class` / `::` / `new` / `use` / type-hint callers), TypeScript/TSX/JS/Vue, Rust, Go, Python, SQL, Markdown, TOML/JSON/YAML, with UTF-8 byte-boundary-safe previews and nested `.gitignore` (`*`, `**`, `?`, `!` negation) + automatic pruning of generated caches (`bootstrap/cache`, `storage/app`, `storage/logs`, `storage/framework`, `_ide_helper.php`, `.cursor`, `node_modules`, lockfiles).
- **Token-Lean `TOON` Protocol:** Compact pipe-delimited rows (`id|rel_path:lines|kind|symbol|score`), hard `max_tokens` budgets, per-file result diversity, 30-second warm MCP sync TTL, persistent SQLite connection across stdio calls, and per-session `[UNCHANGED]` handle deduplication.

---

## Quick Start

Requires [Blood](https://blood-lang.org) (`v0.0.30`+):

```bash
blood pkg fetch
blood check
blood lint
blood test
blood build bseek.main -o bseek
```

### Single-Repository Usage

```bash
# 1. Build or incrementally sync the workspace index
./bseek -m scan -p /path/to/repo

# Force a full rebuild (e.g. after upgrading or changing ignore rules)
./bseek -m rescan -p /path/to/repo

# 2. Folded WizTree-style directory size map (TOON)
./bseek -m tree -p /path/to/repo -d 3 -n 12

# 3. Hybrid, lexical, or semantic search with exact extension filtering
./bseek -m q -p /path/to/repo "leave request route controller"
./bseek -m q -p /path/to/repo -e php -k lex "ApprovalRequestStep"
./bseek -m q -p /path/to/repo -e ts,tsx -k hybrid -n 15 -t 650 "useState"

# 4. Early-stop exact-line grep across UTF-8 workspace files
./bseek -m grep -p /path/to/repo -e php -n 20 "Route::"

# 5. Fetch verified, line-numbered source spans by chunk handle
./bseek -m span -p /path/to/repo c42 c91
```

### Multi-Repo Federated Workspaces

Keep each repository's `.bseek/` index, nested `.gitignore`, and incremental sync completely isolated while searching across all of them with scoped handles (`alias:cN`):

```bash
# 1. Create a workspace registry (.bseek-workspace.json)
./bseek -m ws-init -p /path/to/ws ppl=/path/to/hexat_bridge_ppl bseek=/path/to/bseek

# 2. Scan / sync all registered shards (or filter with -r <alias>)
./bseek -m scan -p /path/to/ws

# 3. Search across all repos (returns ppl:c3786, bseek:c828, ...)
./bseek -m q -p /path/to/ws "leave request route controller"

# 4. Filter to one or more comma-separated repo aliases
./bseek -m q -p /path/to/ws -r bseek "query_semantic_rabitq_pread"

# 5. Fetch verified spans across multiple repos in a single call
./bseek -m span -p /path/to/ws ppl:c3786 bseek:c828
```

### Optional In-Binary Dense Embeddings (Ollama / OpenAI-Compatible)

`bseek` works offline out of the box using local 512-dim Int8 + concept-bridge embeddings. To layer dense model vectors on top without external scripts:

```bash
# Generate/inspect .bseek/embed.json (defaults to local Ollama nomic-embed-text)
./bseek -m embed -p /path/to/repo

# Embed live chunks in-binary over HTTP (optional chunk limit; fail-fast circuit breaker)
./bseek -m embed-run -p /path/to/repo 500

# Re-apply cached .bseek/dense.jsonl sidecar into vectors.i8 + vectors.b1
./bseek -m embed-apply -p /path/to/repo
```

Set `BSEEK_EMBED_KEY` (or `OPENAI_API_KEY`) when targeting an authenticated endpoint.

---

## CLI Reference

```text
bseek [-m MODE] [-p PATH] [-r REPO] [-e EXT] [-k KIND] [-d DEPTH] [-n TOP] [-t TOKENS] [TERMS...]
```

| Flag | Default | Description |
| :--- | :--- | :--- |
| `-m` | `tree` | Mode: `scan` \| `rescan` \| `tree` \| `q` \| `grep` \| `span` \| `ws-init` \| `embed` \| `embed-run` \| `embed-apply` \| `bench` \| `mcp` |
| `-p` | `.` | Target repository root or federated workspace directory containing `.bseek-workspace.json` |
| `-r` | `""` | Optional comma-separated repo alias filter (multi-repo workspaces) |
| `-e` | `""` | Comma-separated exact extensions (e.g. `php,ts,tsx,blade.php,blood`) or buckets (`code`, `web`, `docs`, `cfg`) |
| `-k` | `hybrid` | Query engine mode: `hybrid` (BM25 + RaBitQ/Int8 RRF) \| `lex` (FTS5 BM25) \| `sem` (RaBitQ + `pread` Int8) |
| `-d` | `3` | Max directory depth for `tree` |
| `-n` | `15` | Max entries per directory (`tree`) or max results (`q`, `grep`) |
| `-t` | `650` | Token budget cap for `TOON` output |

---

## MCP Server

Start the persistent stdio JSON-RPC 2.0 MCP server anchored at a single repo or federated workspace:

```bash
./bseek -m mcp -p /path/to/repo-or-workspace
```

Example MCP client config (`mcp.json`):

```json
{
  "mcpServers": {
    "bseek": {
      "command": "/path/to/bseek",
      "args": ["-m", "mcp", "-p", "/path/to/repo-or-workspace"]
    }
  }
}
```

### Exposed MCP Tools

| Tool | Key Arguments | Purpose |
| :--- | :--- | :--- |
| `bseek_tree` | `path?`, `repo?`, `depth?`, `top?`, `max_tokens?`, `rescan?` | Folded WizTree-style size-sorted directory tree |
| `bseek_query` | `query`, `mode?`, `path?`, `repo?`, `ext?`, `limit?`, `max_tokens?`, `rescan?` | Hybrid BM25 + 1-bit RaBitQ / `pread` Int8 RRF search with 30 s warm sync TTL |
| `bseek_span` | `handles` (`["c0"]` or `["ppl:c920"]`), `path?`, `max_tokens?`, `force?` | Verified `pread` source reader with `body_hash` check, stale detection + auto-resync hints, and `[UNCHANGED_IN_CONTEXT]` dedup |
| `bseek_symbol` | `symbol`, `path?`, `repo?`, `ext?`, `callers_limit?`, `max_tokens?` | Exact definitions, workspace-wide incoming callers/refs (including PHP `::class`, `::`, `new`, `use`, type hints), outgoing callees, and file siblings |
| `bseek_grep` | `pattern`, `path?`, `repo?`, `ext?`, `case_sensitive?`, `word?`, `limit?`, `max_tokens?` | Early-stop exact-line substring or word-bounded search returning 1-based line numbers and enclosing `cN` handles |

---

## Measured Performance

Observed on a real 5,687-node Laravel + React/TypeScript monorepo (`28,953` chunks, `46.2 MB` pruned source, Windows x64 release build):

- **Resident MCP RAM slabs:** `4.08 MB` (`meta.bin` 323 KB + `bitmaps.bin` 5.7 KB + `chunks.bin` 1.55 MB + `vectors.b1` 2.21 MB; `14.36 MB` `vectors.i8` stays on disk)
- **Full `rescan` (nested `.gitignore` + batched FTS5 + FWHT RaBitQ + `body_hash`):** `~17.5 s`
- **3 consecutive hybrid MCP `bseek_query` calls (process cold start → warm):** `705 ms` total
- **Cold federated CLI query across 2 repos (`29.5k` chunks):** `408 ms`
- **Early-stop PHP `bseek_grep` (`"return"`, `-e php`, `max_tokens=650`):** `56.5 ms`

Run the built-in synthetic nanosecond benchmark suite anytime with:

```bash
./bseek -m bench
```

## License

MIT — see [LICENSE](LICENSE).
