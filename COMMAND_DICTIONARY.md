# Cisco Configuration AST & Command Reference

This document maps every Cisco configuration construct supported by `tree-sitter-cisco` (`v0.2.0`) to its exact **AST node type**, **named fields**, and **dialect coverage** (IOS, IOS-XE, IOS-XR, NX-OS, ASA).

**Legend:**
- **Dedicated Node**: Parsed into a specialized semantic AST node with named fields.
- **Universal Fallback**: Any Cisco command or nested section not listed below is still parsed cleanly (with zero errors and full indentation nesting) as a `command_statement` with typed primitive arguments and an optional `body: (block)`.

---

## 1. Lexical Primitives (`rules/primitives.js`)

| Node Type | Description | Examples |
|---|---|---|
| `ipv4_address` | IPv4 address, subnet mask, or wildcard mask (semantic role given by parent field) | `192.168.1.1`, `255.255.255.0`, `0.0.0.255` |
| `ipv4_prefix` | IPv4 CIDR prefix | `10.0.0.0/8`, `0.0.0.0/0` |
| `ipv6_address` | IPv6 address (full, compressed, IPv4-embedded, optional zone ID) | `2001:db8::1`, `::1`, `fe80::1%Gi0/1` |
| `ipv6_prefix` | IPv6 CIDR prefix (including IPv4-embedded prefixes) | `2001:db8:acad::/64`, `::/0`, `::FFFF:0.0.0.0/96` |
| `mac_address` | MAC address in Cisco dot, UNIX colon, or dash notation | `aaaa.bbbb.cccc`, `00:11:22:33:44:55` |
| `interface_name` | Cisco interface name (numeric slot/port required; supports IOS-XR rack/slot) | `GigabitEthernet0/1`, `Gi0/1.100`, `ATM0/0/0.38`, `MgmtEth0/RP0/CPU0/0`, `Bundle-Ether1`, `Port-channel1`, `Loopback0`, `Vlan100`, `Dialer1`, `Null0`, `Embedded-Service-Engine0/0` |
| `quoted_string` | Single- or double-quoted literal | `"Main DC Rack 4"`, `'example'` |
| `free_text` | Unstructured rest-of-line text (used after `description` and `remark`) | `## Uplink to ISP (Primary) ##` |
| `number` | Pure integer literal | `1500`, `65001`, `10` |
| `word` | Generic CLI identifier/token (including composite tokens like `65000:1`, `0/38`, `10,20,30-40`, URLs, FQDNs) | `tacacs+`, `65000:1`, `3.uk.pool.ntp.org` |
| `modifier` | Command prefix modifier (`no` or `default`) | `no`, `default` |
| `comment` | Cisco comment line starting with `!` (top-level or indented inside blocks) | `!`, `! IOS-XR` |

---

## 2. Universal Structural Fallback (`grammar.js`)

Any unmapped Cisco configuration statement or arbitrarily deep hierarchical section is represented cleanly without errors:

| Syntax | AST Node | Fields |
|---|---|---|
| `[no\|default] <cmd> [args...]` | `command_statement` | `modifier?`, `name`, `argument*`, `body?` (`block`) |
| Indented child lines under any statement | `block` | Contains `comment`, `description_statement`, `command_statement` (recursive to any depth) |

**Real-world examples automatically handled by the universal fallback:**
- `service ...`, `logging ...`, `ntp ...`, `snmp-server ...`, `aaa ...`, `clock ...`, `ip cef`, `ip http ...`, `ip nat ...`, `ip ssh ...`, `ip access-list logging ...`
- Multi-level blocks: `aaa group server tacacs+ ...`, `ipv6 dhcp pool ...`, `flow record ...`, `flow monitor ...`, `parameter-map ...`, `key chain` → `key` → `key-string`, `archive` → `log config`, `crypto pki trustpoint`, `tacacs server`, `pvc 0/38` inside `interface ATM0/0/0.38`, `af-interface` / `topology` inside `router eigrp`.

---

## 3. System & Global Configuration (`rules/system.js`)

| CLI Syntax | AST Node | Fields | Notes |
|---|---|---|---|
| `version <ver>` | `version_statement` | `version` | Top-level |
| `hostname <name>` / `host <name>` | `hostname_statement` | `name` | Case-insensitive keyword |
| `banner <type> <delim><body><delim>` | `banner_block` | `type`, `body?` (`banner_body`) | Supports `^C`, single-char delimiters (`%`, `#`, ...), ETX (`0x03`), single-line, multi-line, empty body, and standalone `^` inside `^C` banners |
| `[no\|default] username <name> [opts...]` | `username_statement` | `modifier?`, `name`, `option*` | Also accepts `user` |
| `[no\|default] vrf definition <name>` / `vrf context <name>` | `vrf_block` | `modifier?`, `kind`, `name?`, `argument*`, `body?` (`block`) | Supports IOS/IOS-XE (`vrf definition`) and NX-OS (`vrf context`) |
| `line [type] <start> [end]` | `line_block` | `type?`, `start`, `end?`, `body?` (`line_body`) | Supports `line con 0`, `line aux 0`, `line vty 0 4`, and numeric `line 2` |
| `[no\|default] exec-timeout [min [sec]]` | `line_exec_timeout_statement` | `modifier?`, `minutes?`, `seconds?` | Inside `line_body` |
| `[no\|default] transport <dir> [proto...]` | `line_transport_statement` | `modifier?`, `direction`, `protocol*` | Inside `line_body` |
| `[no\|default] description [text]` | `description_statement` | `modifier?`, `text?` (`free_text`) | Also accepts `desc`; available inside any block |

---

## 4. Interface Configuration (`rules/interfaces.js`)

| CLI Syntax | AST Node | Fields | Notes |
|---|---|---|---|
| `[no\|default] interface <name> [opts...]` | `interface_block` | `modifier?`, `name`, `option*`, `body?` (`interface_body`) | Also accepts `int`; supports sub-interface options (`point-to-point`) and nested sub-blocks (`pvc`) |
| `[no\|default] ip address <ip> [mask] [opts...]` | `ip_address_statement` | `modifier?`, `address?`, `mask?`, `mode?`, `option*` | Also accepts `addr`; supports CIDR (`10.0.0.1/24`), `secondary`, `dhcp`, `negotiated`, redacted placeholders, and `no ip address` |
| `[no\|default] ipv6 address <prefix\|ip\|mode> [opts...]` | `ipv6_address_statement` | `modifier?`, `address?`, `mode?`, `option*` | Supports `autoconfig`, `link-local`, `eui-64`, `no ipv6 address` |
| `[no\|default] ip access-group <acl> [dir]` | `ip_access_group_statement` | `modifier?`, `acl`, `direction?` | Named or numbered ACL |
| `[no\|default] [ip] vrf forwarding <vrf>` | `vrf_forwarding_statement` | `modifier?`, `vrf` | Both legacy IOS (`ip vrf forwarding`) and modern IOS-XE (`vrf forwarding`) |
| `[no\|default] shutdown` | `shutdown_statement` | `modifier?` | Also accepts `shut` |
| `[no\|default] switchport [opts...]` | `switchport_statement` | `modifier?`, `option*` | Also accepts `sw`; handles `mode`, `access vlan`, `trunk allowed vlan`, `port-security`, etc. |
| `[no\|default] channel-group <id> [opts...]` | `channel_group_statement` | `modifier?`, `group`, `option*` | EtherChannel / Port-channel membership |
| `[no\|default] standby [group] [opts...]` | `standby_statement` | `modifier?`, `group?`, `option*` | HSRP configuration |
| `[no\|default] mtu [size]` | `mtu_statement` | `modifier?`, `size?` | L3 MTU |
| `[no\|default] bandwidth [kbps]` | `bandwidth_statement` | `modifier?`, `kbps?` | Interface bandwidth |
| `[no\|default] speed [val]` | `speed_statement` | `modifier?`, `speed?` | `auto`, `100`, `1000`, etc. |
| `[no\|default] duplex [mode]` | `duplex_statement` | `modifier?`, `mode?` | `auto`, `full`, `half` |

---

## 5. Routing Configuration (`rules/routing.js`)

| CLI Syntax | AST Node | Fields | Notes |
|---|---|---|---|
| `[no\|default] router <proto> [instance] [opts...]` | `router_block` | `modifier?`, `protocol`, `instance?`, `option*`, `body?` (`router_body`) | Unified for BGP, OSPF, EIGRP (classic & named), IS-IS, RIP across IOS/XE/XR/NX-OS |
| `[no\|default] address-family <fam> [opts...]` | `address_family_block` | `modifier?`, `family`, `option*`, `body?` (`router_body`) | Recursive inside `router_body` |
| `[no\|default] neighbor <peer> [remote-as <as>] [opts...]` | `neighbor_statement` | `modifier?`, `peer`, `remote_as?`, `option*`, `body?` (`block`) | Supports IOS inline syntax and IOS-XR/NX-OS nested neighbor blocks |
| `[no\|default] network <prefix> [mask <m> \| <wc> [area <a>]] [opts...]` | `network_statement` | `modifier?`, `prefix`, `mask?`, `wildcard?`, `area?`, `option*` | Covers BGP (`mask`), OSPF (`wildcard area`), and EIGRP |
| `[no\|default] redistribute <proto> [opts...]` | `redistribute_statement` | `modifier?`, `protocol`, `option*` | Route redistribution |
| `[no\|default] ip\|ipv6 route [vrf <vrf>] <dest> [opts...]` | `static_route_statement` | `modifier?`, `family`, `vrf?`, `destination`, `option*` | IPv4 and IPv6 static routes with optional VRF |
| `[no\|default] route-map <name> [permit\|deny] [seq]` | `route_map_block` | `modifier?`, `name`, `action?`, `sequence?`, `body?` (`route_map_body`) | Route policy blocks |
| `[no\|default] match [args...]` | `match_statement` | `modifier?`, `argument*` | Inside `route_map_body` |
| `[no\|default] set [args...]` | `set_statement` | `modifier?`, `argument*` | Inside `route_map_body` |

---

## 6. Security Configuration (`rules/security.js`)

| CLI Syntax | AST Node | Fields | Notes |
|---|---|---|---|
| `[no\|default] ip access-list standard\|extended <name>` | `access_list_block` | `modifier?`, `family`, `type`, `name`, `body?` (`access_list_body`) | Named IPv4 ACL (global `ip access-list logging ...` cleanly falls back to `command_statement`) |
| `[no\|default] ipv6 access-list <name>` | `access_list_block` | `modifier?`, `family`, `name`, `body?` (`access_list_body`) | Named IPv6 ACL |
| `[seq \| sequence <n>] remark [text]` | `acl_remark` | `sequence?`, `text?` (`free_text`) | Inside `access_list_body` |
| `[seq \| sequence <n>] permit\|deny [args...]` | `acl_entry` | `sequence?`, `action`, `argument*` | Inside `access_list_body`; also accepts `perm` |
| `[no\|default] access-list <id> [remark\|[std\|ext] permit\|deny] ...` | `numbered_acl_statement` | `modifier?`, `name`, `type?`, `action?`, `text?`, `argument*` | Supports IOS numbered ACLs and ASA global ACLs |
| `[no\|default] object-group <type> <name> [opts...]` | `object_group_block` | `modifier?`, `type`, `name`, `option*`, `body?` (`block`) | IOS, NX-OS, and ASA object-groups |

---

## 7. Switching & QoS (`rules/switching_qos.js`)

| CLI Syntax | AST Node | Fields | Notes |
|---|---|---|---|
| `[no\|default] vlan <id> [opts...]` | `vlan_block` | `modifier?`, `id`, `option*`, `body?` (`vlan_body`) | Single VLAN ID, ranges (`10,20-30`), or global VLAN statements |
| `[no\|default] name <name>` | `vlan_name_statement` | `modifier?`, `name` | Inside `vlan_body` |
| `[no\|default] class-map <args...>` | `class_map_block` | `modifier?`, `argument+`, `body?` (`block`) | QoS / inspection class-maps |
| `[no\|default] policy-map <name> [opts...]` | `policy_map_block` | `modifier?`, `name`, `option*`, `body?` (`policy_map_body`) | QoS policy-maps |
| `[no\|default] class <name>` | `policy_class_block` | `modifier?`, `name`, `body?` (`block`) | Nested class blocks inside `policy_map_body` |
