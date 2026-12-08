# Contributing to `tree-sitter-cisco`

This guide defines the architectural principles, grammar conventions, and verification workflow for extending `tree-sitter-cisco`.

---

## 1. Architectural Philosophy: *Structural-First + Semantic Core*

`tree-sitter-cisco` is a **configuration parser** for Cisco IOS, IOS-XE, IOS-XR, NX-OS, and ASA. It deliberately separates two concerns:

1. **Structural Foundation (Always Works, Zero Errors)**:
   - Indentation (`INDENT` / `DEDENT` in `src/scanner.c`) drives arbitrary nesting via `command_statement` + optional `block`.
   - Any unmapped Cisco command is parsed into a structured `command_statement` with typed primitive arguments (`ipv4_address`, `ipv4_prefix`, `ipv6_address`, `ipv6_prefix`, `mac_address`, `interface_name`, `quoted_string`, `number`, `word`).
2. **Semantic Core (High-Value Nodes Only)**:
   - We only add dedicated AST rules for constructs that meaningfully improve topology discovery, automation queries, diffing, or IDE features (e.g., `interface_block`, `router_block`, `access_list_block`, `static_route_statement`, `vlan_block`, `vrf_block`, `banner_block`).
   - **Do NOT** try to encode or auto-generate the entire Cisco CLI dictionary (e.g., from YANG or `?` help crawlers). That causes LR state explosions, lexer conflicts, and version fragility.
   - **Do NOT** add tabular `show` command output parsers or SSH session-framing logic to this grammar; those belong in the SSH client layer and template parsers such as `ntc-templates` (TextFSM) or TTP.

---

## 2. Non-Negotiable Invariants

Every pull request must uphold these four invariants:

1. **Zero GLR conflicts**: `conflicts: $ => []` in `grammar.js`. Never patch ambiguity with GLR conflicts or high numeric `prec(1000)` hacks.
2. **Zero errors on real configs**: `npm run smoke` (`test/fixtures/ios_full_router.cfg`, 592 lines) must exit with code `0` and zero `ERROR` / `MISSING` nodes.
3. **100% passing UTF-8 (no BOM) corpus tests**: `npm test` must pass completely, and every file in `test/corpus/` must be saved as UTF-8 **without** BOM (files with a UTF-8 BOM are silently skipped by `tree-sitter test`).
4. **Minimal external scanner**: `src/scanner.c` owns only stateful/indentation tokens (`INDENT`, `DEDENT`, `NEWLINE`, `BANNER_DELIMITER`, `BANNER_BODY`, `ERROR_SENTINEL`). Never add stateless regex-like tokens (such as IP/subnet validation or prompt matching) to the C scanner.

---

## 3. Expanding Semantic Coverage: Audit & Prioritization

Before adding or deepening grammar rules, run the coverage audit on a real configuration (default: `test/fixtures/ios_full_router.cfg`):

```bash
npm run audit:coverage
# or against any custom config file:
npm run audit:coverage -- path/to/device.cfg
```

Use the audit output to prioritize high-value work along two axes:

1. **Promote fallback commands (`command_statement` → dedicated node)**: Target recurring, high-value command families (e.g. AAA, logging, NTP, SNMP, crypto, NAT, interface security/routing) rather than one-off hardware/platform knobs.
2. **Deepen existing semantic nodes**: Replace generic `option*` / `argument*` tails on high-value nodes with typed `field(...)` sub-clauses while preserving an optional trailing `$._options` / `$._arguments` fallback so vendor/version variants never break parsing.

---

## 4. How to Add or Deepen a Semantic Rule (Step by Step)

### Step 1: Register keywords with `kw()`

Always register new keywords in the relevant module under `rules/` using `kw()` from `rules/primitives.js`:

```js
const { kw, wordExcluding, argExcluding } = require('./primitives');

kw('my-keyword', 'my-abbr'); // creates hidden rule $._kw_my_keyword aliased to 'my-keyword'
```

Why `kw()`?
- It defines a hidden `_kw_*` rule aliased to its canonical string literal (`'my-keyword'`), keeping ASTs clean (no noisy `(kw_...)` nodes) while allowing `"my-keyword" @keyword` in `queries/highlights.scm`.
- It registers the keyword in `rules/primitives.js` so `wordExcluding()` automatically allows that keyword to still appear as a normal `word` argument inside any unmapped `command_statement`.

### Step 2: Keep `command_statement` Conflict-Free with `wordExcluding()` & `argExcluding()`

Whenever you add a new specialized statement to a scope (top-level or inside a specific `*_body`):
- Add its canonical head keyword to that scope's exclusion list (`TOP_LEVEL_OWN_HEADS`, `INTERFACE_OWN_HEADS`, `ROUTER_OWN_HEADS`, `_head_line`, etc.).
- For **multi-word prefixes** whose first token is shared with fallback commands (e.g. `ip ...`, `ipv6 ...`, `tacacs ...`), add the second token to the corresponding `argExcluding()` rule (such as `_arg_top_ip` or `_arg_iface_ip`) and handle the fallback branch explicitly in `command_statement` / `_*_command`.
- When **deepening an existing node** with sub-keyword branches (e.g. `logging host ...` vs `logging buffered ...` vs generic `logging ...`), use `wordExcluding()` / `argExcluding()` for the generic branch so the LR(1) parser dispatches deterministically with `conflicts: $ => []`.

> **Important Tree-sitter `alias()` rule:**
> Always alias a **rule reference** (`alias($._my_command, $.command_statement)`), **never** an inline `seq(...)` (`alias(seq(...), $.command_statement)`). Aliasing a `seq` renames each child element individually instead of wrapping the statement in a single node.

### Step 3: Respect Lexical Precedence Rules

In `rules/primitives.js`, all value primitives (`ipv4_prefix`, `ipv4_address`, `ipv6_prefix`, `ipv6_address`, `mac_address`, `interface_name`, `quoted_string`, `number`, `word`) and all `_kw_*` rules intentionally share **lexical precedence `0`**, with `...keywordRules` declared before `...primitives` (and `word` declared last inside `primitives`).

Why?
- Tree-sitter prunes lower-precedence transitions at accepting DFA states. Keeping equal lexical precedence `0` guarantees **longest-match always wins** — so composite Cisco tokens like `65000:1`, `0/38`, `10,20,30-40`, `3.uk.pool.ntp.org`, and `notification-timer` stay single atomic `word` tokens instead of being split at a leading `number` or `no` keyword.
- On exact-length matches, declaration order breaks ties deterministically (`_kw_*` and typed primitives beat `word`).

### Step 4: Share Argument Lists to Keep `parser.c` Compact

Reuse the shared `$._arguments` and `$._options` rules from `grammar.js` instead of writing fresh `repeat(field(..., $._argument))` loops in every rule. Also define every `wordExcluding(...)` / `argExcluding(...)` subset as its own hidden rule (`_head_*`, `_arg_*`) rather than inlining it inside multiple sequences.

### Step 5: Update Queries, Tests, and Documentation

1. Add test cases in `test/corpus/<module>.txt` (save as UTF-8 **without BOM**). Never run `tree-sitter test -u` without manually reviewing the generated AST.
2. Add any new keywords/node types to `queries/highlights.scm`, `queries/folds.scm`, and `queries/indents.scm`.
3. Update `COMMAND_DICTIONARY.md` (and `CHANGELOG.md` in English).

---

## 5. External Scanner Guidelines (`src/scanner.c`)

`src/scanner.c` must remain pure, portable C99 with zero global mutable state (`static` flags, `getenv`, etc.):

- **Error recovery guard**: Always check `if (valid_symbols[ERROR_SENTINEL]) return false;` at the very start of `tree_sitter_cisco_external_scanner_scan`.
- **Bounds checking**: Always verify `s->indent_count < MAX_INDENT_LEVELS` before pushing onto `indent_stack`, and validate `length` during deserialization.
- **Serialization**: Every field in `Scanner` must be serialized and deserialized deterministically so Tree-sitter's incremental re-parsing stays exact.
- **Comments and blank lines**: Blank lines never alter indentation. Comments (`!`) follow Cisco IOS indentation rules: an indented ` !` opens/stays inside a block, while a dedented `!` closes inner blocks via `DEDENT`.
- **EOF handling**: If a file ends mid-line without `\n`, the scanner emits one virtual `NEWLINE` (guarded by `eof_newline_emitted`) and then flushes any remaining `DEDENT`s.

---

## 6. Verification Checklist

Run all checks before committing:

```bash
npm run generate       # Must succeed in a few seconds with 0 GLR conflicts
npm test               # 100% pass across all corpus files
npm run smoke          # Exit code 0 on test/fixtures/ios_full_router.cfg
npm run audit:coverage # Check semantic vs fallback coverage
npx tree-sitter query queries/highlights.scm test/fixtures/ios_full_router.cfg > /dev/null
```

If updating the release version in `tree-sitter.json`, run:

```bash
npm run sync-metadata
```
