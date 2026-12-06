# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-06

### Changed

- **Unified Single-Grammar Architecture**: Consolidated the repository back into a single root `cisco` grammar dedicated exclusively to Cisco configurations (IOS, IOS-XE, IOS-XR, NX-OS, ASA), removing the duplicate `cisco-config/` package and aligning all 11 language bindings to expose configuration parsing directly.
- **Structural-First + Semantic Core Grammar**: Replaced the previous brittle operational/config grammars with a zero-conflict (`conflicts: []`) LR(1) design combining universal indentation-based block parsing (`command_statement` + recursive `block`) with clean semantic modules (`rules/primitives.js`, `rules/system.js`, `rules/interfaces.js`, `rules/routing.js`, `rules/security.js`, `rules/switching_qos.js`).
- **Minimal C External Scanner**: Rewrote `src/scanner.c` as a self-contained, thread-safe 6-token scanner (`INDENT`, `DEDENT`, `NEWLINE`, `BANNER_DELIMITER`, `BANNER_BODY`, `ERROR_SENTINEL`) with stack bounds checking, virtual EOF newline handling, full `^C`/ETX/single-char banner support, and zero global mutable state.
- **Equal-Precedence Lexical Design**: Removed conflicting lexical `prec()` overrides on primitives so longest-match preserves composite Cisco tokens (`65000:1`, `0/38`, `10,20,30-40`, `3.uk.pool.ntp.org`), while exact matches deterministically resolve keywords and typed primitives (`ipv4_prefix`, `ipv4_address`, `ipv6_prefix`, `ipv6_address`, `mac_address`, `interface_name`, `quoted_string`, `number`).
- **Queries & Documentation**: Updated `queries/highlights.scm`, `queries/folds.scm`, `queries/indents.scm`, `README.md`, `COMMAND_DICTIONARY.md`, and `CONTRIBUTING_GRAMMAR.md` to match the v0.2 architecture.

### Added

- **Comprehensive UTF-8 (no BOM) Corpus Suite**: Added 9 modular test corpus files (`primitives`, `structure_and_nesting`, `banner`, `system`, `interfaces`, `routing`, `security`, `switching_qos`, `dialects_xr_nxos_asa`) with 14 verified test cases passing at 100%.
- **Real-World Smoke Test (`npm run smoke`)**: Added `test/fixtures/ios_full_router.cfg` (592-line Cisco IOS router configuration) verified to parse with zero `ERROR` and zero `MISSING` nodes.
- **Extended Primitive Support**: Added IPv4-embedded IPv6 prefixes (`::FFFF:0.0.0.0/96`), IPv4 CIDR prefixes, IOS-XR rack/slot interface names (`MgmtEth0/RP0/CPU0/0`, `Bundle-Ether1`), and single/double-quoted strings.

### Fixed

- Fixed silent skipping of UTF-8 BOM corpus files by `tree-sitter test`.
- Fixed `banner` parsing (previously broken due to unhandled `BANNER_TRIGGER` token) and standalone `^` characters inside `^C` banner bodies.
- Fixed false `interface_name` matches on plain words (`lo`, `se`, `po`, `vlan 10`) by requiring numeric slot/port suffixes with no internal whitespace.
- Fixed trailing-space handling before line endings and EOF lines without a trailing newline (e.g., `end`).
- Fixed nested indentation under blocks starting with indented `!` comments (such as named `router eigrp`).
- Fixed `CONSOLE_NOISE` erroneously stripping `[...]` sequences from configuration lines by removing console noise scanning from the configuration parser.

### Removed

- Removed `cisco-config/` duplicate subpackage, operational `show` grammar (`rules/operational.js`), `queries/injections.scm`, obsolete debug/trace scripts, build artifacts committed in root, and unused `@modelcontextprotocol/sdk` dev dependency.

## [0.1.0] - 2026-04-13

### Added

- **Language Bindings**: Full support for 11 languages (Node.js, Python, Rust, Go, Java, C#, Swift, Ruby, PHP, Perl, C/C++).
- **Core Grammar**: Initial support for Cisco IOS, XE, XR, NX-OS, and ASA configuration dialects.
- **Operational Data**: Initial experimental support for diagnostic `show` commands, `ping`, `traceroute`, and `dir`.
- **Developer Experience**: Metadata synchronization script `npm run sync-metadata`, syntax highlighting/folding/indentation queries, universal Makefile, and contribution guide.

---
*Development started on 2026-04-09.*
