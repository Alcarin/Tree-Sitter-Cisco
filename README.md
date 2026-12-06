# tree-sitter-cisco

A fast, deterministic, incremental [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) parser for **Cisco device configurations** (**IOS, IOS-XE, IOS-XR, NX-OS, and ASA**).

---

## Overview

`tree-sitter-cisco` turns Cisco running/startup configuration files (`.cfg`, `.conf`, `show running-config` dumps, and live editor/SSH buffers) into a clean, queryable **Concrete Syntax Tree (CST)** with exact byte and line/column spans.

### Architecture: *Structural-First + Semantic Core*

Cisco CLI spans thousands of commands across multiple operating systems and software releases. Instead of trying to enumerate every CLI command (which causes LR state explosions and brittle parsers), `tree-sitter-cisco` combines two layers with **zero GLR conflicts**:

1. **Universal Indentation Structure (Zero-Error Foundation)**:
   - Every unmapped Cisco command or nested section (e.g., `aaa group server`, `flow record`, `key chain` → `key`, `archive` → `log config`, `crypto pki trustpoint`, `pvc 0/38`) is parsed into a structured `command_statement` with optional `modifier` (`no` / `default`), `name`, typed `argument` nodes, and arbitrary-depth indented `body: (block)`.
   - Handles real-world Cisco quirks cleanly: `!` top-level and indented comments, multi-line `banner` delimiters (`^C`, `%`, `#`, ETX), trailing spaces, and files ending at EOF without a trailing newline.
2. **Semantic Core**:
   - High-value networking constructs get dedicated AST nodes and named fields for topology discovery, network automation, diffing, and IDE tooling:
     - **System**: `version_statement`, `hostname_statement`, `banner_block`, `username_statement`, `vrf_block`, `line_block`
     - **Interfaces**: `interface_block` (`description_statement`, `ip_address_statement`, `ipv6_address_statement`, `ip_access_group_statement`, `vrf_forwarding_statement`, `shutdown_statement`, `switchport_statement`, `channel_group_statement`, `standby_statement`, `mtu_statement`, `bandwidth_statement`, `speed_statement`, `duplex_statement`)
     - **Routing**: `router_block` (BGP, OSPF, EIGRP, IS-IS, RIP), `address_family_block`, `neighbor_statement`, `network_statement`, `redistribute_statement`, `static_route_statement`, `route_map_block`
     - **Security**: `access_list_block` (named IPv4 & IPv6), `numbered_acl_statement`, `acl_entry`, `acl_remark`, `object_group_block`
     - **Switching & QoS**: `vlan_block`, `class_map_block`, `policy_map_block`, `policy_class_block`

> **Scope note (Configurations vs. `show` outputs):**
> `tree-sitter-cisco` focuses strictly on **device configurations**. For tabular operational command outputs (`show interfaces`, `show ip bgp summary`, `show cdp neighbors`, etc.), pair `tree-sitter-cisco` with a report/template parser such as **TextFSM / `ntc-templates`** or **TTP**, or structured device APIs (NETCONF/RESTCONF/gNMI).

---

## Supported Primitives

- `ipv4_address` (`192.168.1.1`) & `ipv4_prefix` (`10.0.0.0/8`)
- `ipv6_address` (`2001:db8::1`, `fe80::1%Gi0/1`) & `ipv6_prefix` (`2001:db8::/32`, `::FFFF:0.0.0.0/96`)
- `mac_address` (`aaaa.bbbb.cccc`, `00:11:22:33:44:55`, `00-11-22-33-44-55`)
- `interface_name` (`GigabitEthernet0/1`, `Gi0/1.100`, `ATM0/0/0.38`, `MgmtEth0/RP0/CPU0/0`, `Bundle-Ether1`, `Port-channel1`, `Loopback0`, `Vlan100`, `Dialer1`, `Null0`, ...)
- `quoted_string` (`"..."` and `'...'`), `free_text` (`description` / `remark`), `number`, `word`, `modifier` (`no` / `default`)

See [COMMAND_DICTIONARY.md](COMMAND_DICTIONARY.md) for the complete AST node and field reference.

---

## Example AST

Input:

```cisco
hostname Core-R1
!
interface GigabitEthernet0/1
 description Uplink to ISP
 ip address 192.168.1.1 255.255.255.0
 no shutdown
!
```

Parsed AST:

```scheme
(config_file
  (hostname_statement
    name: (word))
  (comment)
  (interface_block
    name: (interface_name)
    body: (interface_body
      (description_statement
        text: (free_text))
      (ip_address_statement
        address: (ipv4_address)
        mask: (ipv4_address))
      (shutdown_statement
        modifier: (modifier))))
  (comment))
```

---

## Project Structure

```text
├── grammar.js               # Entry point, universal block structure, rule aggregation
├── rules/
│   ├── primitives.js        # Lexical primitives & keyword registry (`kw`, `wordExcluding`)
│   ├── system.js            # version, hostname, banner, username, vrf, line, description
│   ├── interfaces.js        # interface_block & L1/L2/L3 sub-statements
│   ├── routing.js           # router_block, address-family, static routes, route-map
│   ├── security.js          # named/numbered ACLs, object-group
│   └── switching_qos.js     # vlan, class-map, policy-map
├── src/
│   ├── scanner.c            # Minimal 6-token C external scanner (INDENT/DEDENT/NEWLINE/BANNER)
│   └── parser.c             # Generated Tree-sitter C parser
├── queries/
│   ├── highlights.scm       # Syntax highlighting queries
│   ├── folds.scm            # Code folding queries
│   └── indents.scm          # Indentation queries
├── bindings/                # Language bindings (C, Go, Rust, Python, Node, Java, C#, Swift, Ruby, PHP, Perl)
└── test/
    ├── corpus/              # UTF-8 (no BOM) Tree-sitter corpus tests
    └── fixtures/            # Real-world Cisco config smoke tests
```

---

## Development

### Prerequisites

- Node.js & npm
- A C99 compiler (`gcc`, `clang`, or MSVC)

### Common Commands

```bash
npm install          # Install dependencies (includes tree-sitter-cli)
npm run generate     # Regenerate src/parser.c from grammar.js
npm test             # Run all corpus tests
npm run smoke        # Parse the 592-line real router fixture (must exit 0)
npm run sync-metadata # Sync version & metadata from tree-sitter.json to all bindings
```

For grammar design rules and contribution guidelines, read [CONTRIBUTING_GRAMMAR.md](CONTRIBUTING_GRAMMAR.md).

---

## License

MIT — Copyright © Francesco Rubeo.
