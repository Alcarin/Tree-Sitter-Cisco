# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Batch Coverage & Error Audit Tooling (`npm run audit:batch`)**: Added `scripts/audit-batch.js` to benchmark parse error rates and semantic AST coverage across large multi-dialect config corpora (IOS, NX-OS, IOS-XR, ASA), alongside single-file `npm run audit:coverage` (`scripts/audit-coverage.js`).
- **Multi-Dialect Semantic Deepening (91.0% all-level / 97.7% top-level on self-contained fixtures; 85.5% all-level / 97.1% top-level across 521 Batfish & Ansible configs, with 0 GLR conflicts)**:
  - **New Dedicated Semantic Bodies**: `vrf_body` (`rd`, `route-target`, `import`/`export`, `vni`, `address-family`, NX-OS VRF static routes), `route_policy_body` (IOS-XR RPL `if`/`elseif`/`else`/`endif`/`pass`/`drop`/`done`/`apply`/`delete`/`prepend`/`set`), `rpl_set_body` (`rpl_set_entry` for `prefix-set`, `community-set`, `extcommunity-set`, `as-path-set`, `rd-set`), `ntp_body` (IOS-XR `ntp` block), `object_body` (ASA/IOS/NX-OS `object` & `object-group` entries + object NAT), and `class_map_body` (`match_statement`).
  - **Cross-Dialect Routing & Policy**: `bgp_statement`, `eigrp_statement`, `aggregate_address_statement`, `area_statement` (inline & IOS-XR hierarchical), `router_interface_block`, `router_vrf_block`, `router_template_block`, `router_neighbor_group_block`, `neighbor_statement` hierarchical `router_body` (`remote-as`, `update-source`, `send-community`, `timers`, `next-hop-self`, `route-map`), `distribute_list_statement`, `auto_cost_statement`, `maximum_paths_statement`, `distance_statement`, `default_information_statement`, `default_metric_statement`, `summary_address_statement`, `router_auth_statement`, `message_digest_key_statement`, IS-IS (`net`, `is-type`, `metric-style`), IOS-XR prefix-first `xr_static_route_statement`, `mpls_block`, `l2vpn_block`, `multicast_routing_block`, `community_list_statement`, `ip_bgp_community_statement`, `continue_statement`.
  - **NX-OS & VXLAN/EVPN**: `switchname` alias in `hostname_statement`, `ip access-list <NAME>` (without `standard`/`extended`), `mac access-list <NAME>`, `addrgroup` in `acl_endpoint`, `boot_statement`, `system_statement`, `role_block`, `telemetry_block`, `track_block`, `ip_sla_block`, `fabric_statement`, `nv_statement`, `evpn_block`, `ip_pim_statement`, `ip_as_path_statement`, `tacacs_server_statement`, `ip_router_statement`, `ip_forward_statement`, `hsrp_block`, `member_vni_statement`, `udld_statement`, `source_interface_statement`, `load_interval_statement`, `autostate_statement`, `negotiate_statement`, `vn_segment_statement`, `vlan_state_statement`, `vlan_mode_statement`, `line_session_limit_statement`, `line_absolute_timeout_statement`.
  - **IOS-XR**: `#` comments in `comment`, `ipv4 access-list <NAME>` (block & inline), `ip|ipv4|ipv6 access-group`, `vrf <NAME>` on interface, `bundle_statement`, `lacp_statement`, `bfd_statement`, `lldp_statement`, `rewrite_statement`, `iface_flow_statement`, `domain_statement`, `end-class-map`/`end-policy-map`.
  - **ASA & IOS-XE Enterprise**: `ASA Version <ver>`, `failover_statement`, `asa_route_statement`, `same_security_traffic_statement`, `nat_statement`, `group_policy_block`, `tunnel_group_block`, `ssh|http|telnet` access statements, `access-list ... line <n>`, `object`/`any4`/`any6` ACL endpoints, `crypto_prf_statement`, `crypto_mode_statement`, `crypto_proposal_statement`, `crypto_psk_statement`, `crypto_peer_block`, `zone_block`, `zone_pair_block`, `zone_member_statement`, `bfd_template_block`, `device_tracking_block`, `tunnel_statement`, `ip_mtu_statement`, `access_session_statement`, `dot1x_statement`, `iface_crypto_statement`, `ip_bootp_statement`, `ip_gratuitous_arps_statement`, `ip domain-lookup`/`domain-list`.
- **Self-Contained Multi-OS Fixtures & Expanded Corpus**: Added `test/fixtures/iosxe_enterprise_core.cfg` (456 lines) and expanded `nxos_switch.cfg` (307 lines), `iosxr_router.cfg` (298 lines), and `asa_firewall.cfg` (202 lines) to 1,855 total fixture lines in `npm run smoke`; updated `queries/folds.scm`, `queries/indents.scm`, and `queries/tags.scm`; expanded the corpus suite to **39 passing tests**.

### Fixed

- Fixed multi-dialect parse edge cases discovered via 521-file batch auditing: NX-OS `version 9.2(3) Bios:version`, `line console`/`line vty` (no numbers), `bandwidth inherit`, `shutdown force`, `no switchport access vlan`, `no vrf member`, `no source-interface`; IOS `line 0/0/0 0/0/12`, `ipv6 access-list standard|extended`, block-form `access-list <NAME> standard|extended`; IOS-XR `ntp` block and inline `ipv4 access-list`; ASA `access-list ... object <NAME>` / `any4` / `any6` and single-line un-delimited `banner` via bounded delimiter lookahead in `src/scanner.c`.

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
