// site/js/data.js : recorded bseek v0.1.0 output and README measurements shown on the page

// path:bytes for every file in the repository at d644c8a
const FILE_SIZES = `.gitattributes:19 .github/workflows/ci.yml:3089 .gitignore:226 AGENTS.md:251 LICENSE:1066 README.md:11144 package.blood:903 package.lock:3910 src/bench/suite.blood:4985 src/extract/chunker.blood:50123 src/main.blood:21395 src/mcp/jsonrpc.blood:9406 src/mcp/server.blood:66503 src/mcp/tools.blood:536 src/scanner/prune.blood:7506 src/scanner/walk.blood:15674 src/search/embed.blood:27751 src/search/lexical.blood:28030 src/search/refs.blood:18917 src/search/rrf.blood:1586 src/search/vector.blood:43811 src/store/arena.blood:8658 src/store/bitmap.blood:4583 src/store/incremental.blood:17372 src/store/manifest.blood:8153 src/store/span.blood:18529 src/store/toon.blood:1142 src/store/workspace.blood:10443 src/types.blood:1066 test/arena_tests.blood:1353 test/bench/pipeline_bench_tests.blood:956 test/bitmap_tests.blood:1089 test/chunker_tests.blood:1323 test/cli_tests.blood:468 test/e2e/mcp_pipeline_tests.blood:4676 test/feature/agent_eval_fixes_tests.blood:22650 test/feature/dense_embed_tests.blood:2221 test/feature/embed_batch_tests.blood:10322 test/feature/fts_delete_tests.blood:2313 test/feature/incremental_sync_tests.blood:4261 test/feature/round4_regex_symbol_cache_tests.blood:8566 test/feature/scale_pread_rabitq_workspace_tests.blood:10475 test/lexical_tests.blood:973 test/manifest_tests.blood:1703 test/mcp_bugfix_tests.blood:5034 test/mcp_tests.blood:5468 test/rrf_tests.blood:327 test/span_tests.blood:1334 test/toon_tests.blood:824 test/unit/chunker_ast_tests.blood:5500 test/unit/embed_tests.blood:2989 test/unit/incremental_tests.blood:1839 test/unit/prune_tests.blood:5025 test/vector_tests.blood:1797 test/walk_tests.blood:898 workspace.blood:132`;

export const files = FILE_SIZES.split(' ').map((entry) => {
  const [path, bytes] = entry.split(':');
  return { path, bytes: Number(bytes) };
});

// each hit is [path, lines, symbol]
export const queries = [
  { text: 'parse gitignore rules', hits: [
    ['src/store/manifest.blood', '251-287', 'load_gitignore_rules'],
    ['src/scanner/prune.blood', '40-60', 'push_ignore_layer'],
    ['src/store/manifest.blood', '288-291', 'is_ignored'],
    ['src/scanner/prune.blood', '20-25', 'IgnoreLayer'],
    ['src/scanner/walk.blood', '256-277', 'scan_tree'],
  ] },
  { text: 'reciprocal rank fusion', hits: [
    ['test/rrf_tests.blood', '1-8', 'rrf'],
    ['src/types.blood', '32-42', 'SearchHit'],
    ['src/search/rrf.blood', '3-8', 'rrf_term_score'],
    ['src/search/vector.blood', '669-728', 'query_hybrid_with_vec'],
    ['README.md', '25-35', 'Key Design Properties'],
  ] },
  { text: 'how are deleted files removed from the index', hits: [
    ['src/store/incremental.blood', '463-480', 'sync_workspace_in_db'],
    ['src/store/incremental.blood', '299-342', 'patch_workspace_in_db'],
    ['src/store/span.blood', '242-249', 'SpanFetchResult'],
    ['test/feature/incremental_sync_tests.blood', '1-60', 'incremental_sync'],
    ['src/scanner/walk.blood', '53-81', 'should_skip_index_file'],
  ] },
  { text: 'stop grep when the token budget is spent', hits: [
    ['src/search/refs.blood', '526-569', 'grep_workspace_checked'],
    ['src/search/vector.blood', '63-80', 'is_stop_token'],
    ['src/mcp/server.blood', '705-750', 'exec_bseek_grep'],
    ['test/toon_tests.blood', '1-29', 'toon'],
    ['src/store/span.blood', '619-642', 'fetch_spans_with_mode'],
  ] },
];

// ms is where a lane stops, label keeps the exact published figure
export const races = [
  { name: 'find callers', note: 'all three find the same 8 files that use ApprovalRequestStep. asking bseek again takes 0.2 ms.',
    lanes: [['bseek', 25, '25 ms'], ['ripgrep', 404, '404 to 522 ms'], ['git grep', 576, '576 ms']] },
  { name: 'regex', note: 'Route::(get|post). bseek stops at its token budget with the top 43 hits, and ripgrep lists all 285 lines.',
    lanes: [['bseek', 40, '40 ms'], ['ripgrep', 324, '324 ms'], ['git grep', 352, '352 ms']] },
  { name: 'broad grep', note: 'the word "return" in PHP. bseek stops at its token budget, and ripgrep lists all 14,575 lines.',
    lanes: [['bseek', 1.3, '1.3 ms'], ['ripgrep', 400, '400 ms'], ['git grep', 264, '264 ms']] },
  { name: 'UTF-8', note: 'a multi-byte search for the peso sign, ₱.',
    lanes: [['bseek', 323, '323 ms'], ['ripgrep', 456, '456 ms'], ['git grep', 675, '675 ms']] },
];

// top of `-k lex` and `-k sem` for "parse gitignore rules"
export const rankings = {
  lex: ['push_ignore_layer', 'load_gitignore_rules', 'is_ignored', 'IgnoreLayer'],
  sem: ['load_gitignore_rules', 'is_ignored', 'parse_ignore_rule', 'push_ignore_layer', 'parse_chunk_handle', 'IgnoreLayer'],
};

// .bseek/ after scanning the bseek repository
export const organs = [
  ['lexical.sqlite', 356352, 'word index for BM25, contentless'],
  ['vectors.i8', 312016, '8-bit vectors, read from disk for the final score'],
  ['vectors.b1', 48016, '1-bit codes, held in memory for screening'],
  ['chunks.bin', 29837, 'byte and line pointers with a 64-bit hash per chunk'],
  ['meta.bin', 3242, 'directory tree with sizes and modified times'],
  ['manifest.bin', 1588, 'per-file record of what changed since the last scan'],
  ['bitmaps.bin', 176, 'file-type masks that skip whole groups of files'],
];

export const tools = [
  { name: 'bseek_query', about: 'ranked search in plain English', cmd: '$ bseek -m q -n 5 "parse gitignore rules"', out: `root: .
cols: id|rel_path:lines|kind|symbol|score
c484|src/store/manifest.blood:251-287|fn|load_gitignore_rules|991
c216|src/scanner/prune.blood:40-60|fn|push_ignore_layer|976
c485|src/store/manifest.blood:288-291|fn|is_ignored|975
c213|src/scanner/prune.blood:20-25|type|IgnoreLayer|945
c242|src/scanner/walk.blood:256-277|fn|scan_tree|469` },
  { name: 'bseek_symbol', about: 'definition, callers and neighbors', cmd: 'bseek_symbol { "symbol": "fuse_rankings" }', out: `root: .
cols: id|rel_path:lines|kind|symbol|rel
c360|src/search/rrf.blood:9-51|fn|fuse_rankings|match
c393|src/search/vector.blood:718|fn|query_hybrid_with_vec|caller
c422|src/search/vector.blood:1464|fn|fuse_lex_and_sem_hits|caller
c587|test/rrf_tests.blood:6|mod|bseek.tests.rrf|caller
c358|src/search/rrf.blood:1-2|mod|bseek.search.rrf|sibling
c359|src/search/rrf.blood:3-8|fn|rrf_term_score|sibling
c361|src/search/rrf.blood:52-63|fn|upsert_score|sibling
# calls(c360): upsert_score, rrf_term_score, len` },
  { name: 'bseek_grep', about: 'literal or PCRE regex, stops early', cmd: '$ bseek -m rgrep -n 5 "query_(semantic|hybrid)_rabitq"', out: `root: .
cols: id|rel_path:line|symbol|text
c110|src/main.blood:208|run_query_cmd+|bseek.search.vector.query_hybrid_rabitq_pread(
c110|src/main.blood:224|run_query_cmd+|bseek.search.vector.query_hybrid_rabitq_pread(
c186|src/mcp/server.blood:1234|run_session_cached_query_in_db|let hits = bseek.search.vector.query_hybrid_rabitq_pread(
c193|src/mcp/server.blood:1406|query_one_repo_hits|bseek.search.vector.query_hybrid_rabitq_pread(
c420|src/search/vector.blood:1330|query_semantic_rabitq_pread|pub fn query_semantic_rabitq_pread(
# stopped at limit=5 (narrow with ext/pattern or raise limit)` },
  { name: 'bseek_span', about: 'verified lines for a result', cmd: '$ bseek -m span c359', out: `--- c359|src/search/rrf.blood:3-8|fn|rrf_term_score ---
3| /// Reciprocal Rank Fusion (RRF) for merging BM25 and quantized vector candidate lists.
4| /// Computes \`100000 / (k + rank)\` in fixed-point integers to avoid float drift.
5| pub fn rrf_term_score(rank_zero_based: u32, k: u32) -> u32 {
6|   100000 / (k + rank_zero_based + 1)
7| }
8| ` },
  { name: 'bseek_tree', about: 'the repository by size, folded', cmd: '$ bseek -m tree -d 2 -n 6', out: `root: . (479.7KB, 56 files)
cols: path|size|kind
src/|357.5KB|dir
  search/|117.2KB|dir
  mcp/|74.6KB|dir
  store/|67.2KB|dir
  extract/|48.9KB|dir
  scanner/|22.6KB|dir
  main.blood|20.8KB|file
  # +2 smaller entries folded
test/|101.9KB|dir` },
];

const RELEASE = 'https://github.com/Vustron/bseek/releases/latest/download';

export const installs = [
  { name: 'Linux', note: 'x86_64 binary from the latest release.', code: `curl -fL ${RELEASE}/bseek-linux-x86_64 -o bseek
chmod +x bseek
./bseek -m scan -p /path/to/repo
./bseek -m q -p /path/to/repo "where are users logged in"` },
  { name: 'macOS', note: 'Apple silicon binary from the latest release.', code: `curl -fL ${RELEASE}/bseek-macos-arm64 -o bseek
chmod +x bseek
./bseek -m scan -p /path/to/repo
./bseek -m q -p /path/to/repo "where are users logged in"` },
  { name: 'from source', note: 'needs Blood v0.0.30 or later. use this on Windows.', code: `git clone https://github.com/Vustron/bseek
cd bseek
blood pkg fetch
blood build bseek.main -o bseek` },
  { name: 'MCP config', note: 'add this to your agent\'s mcp.json, with full paths.', code: `{
  "mcpServers": {
    "bseek": {
      "command": "/path/to/bseek",
      "args": ["-m", "mcp", "-p", "/path/to/repo"]
    }
  }
}` },
];
