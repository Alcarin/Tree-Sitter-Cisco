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
- Rare or platform-specific commands such as `warm-reboot`, `vstack`, `vpdn`, `bba-group`, `multilink`, `ip port-map`, `ip inspect`, `ip bootp`, `ip gratuitous-arps`.
- Multi-level hardware/protocol sub-blocks: `pvc 0/38` inside `interface ATM0/0/0.38`, `af-interface` / `topology` inside `router eigrp`, `log config` inside `archive`.

---

## 3. System & Global Configuration (`rules/system.js`)

| CLI Syntax | AST Node | Fields | Notes |
|---|---|---|---|
| `version <ver>` | `version_statement` | `version` | Top-level |
| `hostname <name>` / `host <name>` | `hostname_statement` | `name` | Case-insensitive keyword |
| `banner <type> <delim><body><delim>` | `banner_block` | `type`, `body?` (`banner_body`) | Supports `^C`, single-char delimiters (`%`, `#`, ...), ETX (`0x03`), single-line, multi-line, empty body, and standalone `^` inside `^C` banners |
| `[no\|default] username <name> [privilege <n>] [secret\|password [enc] [val]] [opts...]` | `username_statement` | `modifier?`, `name`, `privilege?`, `auth_type?`, `encryption?`, `value?`, `option*` | Also accepts `user` / `priv` |
| `[no\|default] enable secret\|password [enc] [val] [opts...]` | `enable_statement` | `modifier?`, `kind`, `encryption?`, `value?`, `option*` | Supports redacted hashes (`enable secret 5`) |
| `[no\|default] service <name> [opts...]` | `service_statement` | `modifier?`, `name`, `option*` | Global IOS/IOS-XE services (`service password-encryption`, `service timestamps`) |
| `[no\|default] feature <name> [opts...]` | `feature_statement` | `modifier?`, `name`, `option*` | NX-OS feature enablement (`feature bgp`, `feature vpc`, `feature nv overlay`) |
| `[no\|default] clock <kind> [opts...]` | `clock_statement` | `modifier?`, `kind`, `option*` | `clock timezone`, `clock summer-time` |
| `[no\|default] errdisable <action> [opts...]` | `errdisable_statement` | `modifier?`, `action`, `option*` | `errdisable recovery cause ...` |
| `[no\|default] key chain <name>` | `key_chain_block` | `modifier?`, `name`, `body?` (`block`) | Authentication key chain block |
| `[no\|default] ip ssh version\|source-interface\|...` | `ip_ssh_statement` | `modifier?`, `version?`, `interface?`, `option*` | SSH server settings |
| `[no\|default] ip http server\|secure-server\|access-class\|authentication\|tls-version ...` | `ip_http_statement` | `modifier?`, `feature?`, `acl?`, `method?`, `version?`, `option*` | HTTP/HTTPS management server hardening & audit |
| `[no\|default] ip\|ipv6 cef [opts...]` | `ip_cef_statement` | `modifier?`, `family`, `option*` | Cisco Express Forwarding |
| `[no\|default] ip\|ipv6 source-route [opts...]` | `ip_source_route_statement` | `modifier?`, `family`, `option*` | IP/IPv6 source routing toggle |
| `[no\|default] ip\|ipv6 icmp [opts...]` | `ip_icmp_statement` | `modifier?`, `family`, `option*` | ICMP rate-limiting / error-interval |
| `[no\|default] ip telnet\|ftp\|tftp\|tacacs\|radius source-interface <if>` | `ip_mgmt_service_statement` | `modifier?`, `protocol`, `interface?`, `option*` | Management protocol source-interface & options |
| `[no\|default] ip\|ipv6 dhcp pool <name>` | `ip_dhcp_pool_block` | `modifier?`, `family`, `name`, `body?` (`block`) | IPv4 and IPv6 DHCP server pool blocks |
| `[no\|default] ip name-server [vrf <vrf>] <srv>+` | `ip_name_server_statement` | `modifier?`, `vrf?`, `server+` | DNS name servers |
| `[no\|default] ip domain <kind> ...` / `ip domain-name <name>` | `ip_domain_statement` | `modifier?`, `kind?`, `name?`, `option*` | `ip domain name`, `ip domain lookup`, `ip domain retry`, NX-OS `ip domain-name` |
| `[no\|default] ip dns [opts...]` | `ip_dns_statement` | `modifier?`, `option*`, `body?` (`block`) | DNS views and global DNS settings |
| `[no\|default] ip forward-protocol [opts...]` | `ip_forward_protocol_statement` | `modifier?`, `option*` | Protocol forwarding |
| `[no\|default] ipv6 unicast-routing` | `ipv6_unicast_routing_statement` | `modifier?` | Global IPv6 routing enablement |
| `[no\|default] login [opts...]` | `login_statement` | `modifier?`, `option*` | Global login hardening (`login block-for`, `login delay`, `login on-failure`) |
| `[no\|default] security <cat> [opts...]` | `security_statement` | `modifier?`, `category`, `option*` | `security passwords min-length`, `security authentication failure rate` |
| `boot-start-marker` / `boot-end-marker` | `boot_marker_statement` | — | Boot configuration markers |
| `[no\|default] archive [opts...]` | `archive_block` | `modifier?`, `option*`, `body?` (`mgmt_body`) | Configuration archiving & rollback (`archive_path_statement`, `archive_log_block`, `archive_hidekeys_statement`, `logging_statement`) |
| `[no\|default] redundancy [opts...]` | `redundancy_block` | `modifier?`, `option*`, `body?` (`block`) | High-availability redundancy block |
| `[no\|default] control-plane [opts...]` | `control_plane_block` | `modifier?`, `option*`, `body?` (`mgmt_body`) | Control Plane Policing (CoPP) block (`service_policy_statement`) |
| `[no\|default] vstack [opts...]` | `vstack_statement` | `modifier?`, `option*` | Cisco Smart Install toggle (`no vstack` CIS/CVE-2018-0171 audit) |
| `[no\|default] license <kind> [opts...]` | `license_statement` | `modifier?`, `kind`, `option*` | Licensing (`license udi`, `license boot`) |
| `[no\|default] memory <kind> [opts...]` | `memory_statement` | `modifier?`, `kind`, `option*` | Memory reservation settings |
| `[no\|default] scheduler <kind> [opts...]` | `scheduler_statement` | `modifier?`, `kind`, `option*` | CPU scheduler allocation |
| `[no\|default] configuration <kind> [opts...]` | `configuration_statement` | `modifier?`, `kind`, `option*` | Configuration lock mode (`configuration mode exclusive`) |
| `end` | `end_statement` | — | End-of-configuration marker |
| `[no\|default] logging host\|source-interface\|buffered\|<ip> [opts...]` | `logging_statement` | `modifier?`, `host?`, `interface?`, `option*` | Top-level and inside `line_body` (`logging synchronous`) |
| `[no\|default] ntp server\|peer\|source [vrf <vrf>] <target> [opts...]` | `ntp_statement` | `modifier?`, `kind?`, `vrf?`, `target?`, `interface?`, `option*` | Supports VRF-aware NTP servers/peers and global NTP options |
| `[no\|default] snmp-server community\|group\|user\|host\|location\|contact\|trap-source\|enable ...` | `snmp_server_statement` | `modifier?`, `community?`, `access?`, `acl?`, `group?`, `user?`, `version?`, `security_level?`, `host?`, `interface?`, `text?`, `option*` | SNMPv2c (`RO`/`RW` + ACL) and SNMPv3 (`group`/`user`), `location`/`contact` capture `free_text` |
| `[no\|default] vrf definition <name>` / `vrf context <name>` | `vrf_block` | `modifier?`, `kind`, `name?`, `argument*`, `body?` (`block`) | Supports IOS/IOS-XE (`vrf definition`) and NX-OS (`vrf context`) |
| `line [type] <start> [end]` | `line_block` | `type?`, `start`, `end?`, `body?` (`line_body`) | Supports `line con 0`, `line aux 0`, `line vty 0 4`, and numeric `line 2` |
| `[no\|default] exec-timeout [min [sec]]` | `line_exec_timeout_statement` | `modifier?`, `minutes?`, `seconds?` | Inside `line_body` |
| `[no\|default] session-timeout [min] [opts...]` | `line_session_timeout_statement` | `modifier?`, `minutes?`, `option*` | Inside `line_body` |
| `[no\|default] exec` | `line_exec_statement` | `modifier?` | Inside `line_body` (`no exec`) |
| `[no\|default] password [enc] [val] [opts...]` | `line_password_statement` | `modifier?`, `encryption?`, `value?`, `option*` | Inside `line_body` (line password audit) |
| `[no\|default] transport <dir> [proto...]` | `line_transport_statement` | `modifier?`, `direction`, `protocol*` | Inside `line_body` |
| `[no\|default] login [opts...]` | `line_login_statement` | `modifier?`, `option*` | Inside `line_body` (`login local`, `login authentication ...`) |
| `[no\|default] [ipv6] access-class <acl> [dir] [opts...]` | `line_access_class_statement` | `modifier?`, `family?`, `acl`, `direction?`, `option*` | Inside `line_body` (IPv4 and IPv6 VTY access-class) |
| `[no\|default] description [text]` | `description_statement` | `modifier?`, `text?` (`free_text`) | Also accepts `desc`; available inside any block |

---

## 4. Interface Configuration (`rules/interfaces.js`)

| CLI Syntax | AST Node | Fields | Notes |
|---|---|---|---|
| `[no\|default] interface <name> [opts...]` | `interface_block` | `modifier?`, `name`, `option*`, `body?` (`interface_body`) | Also accepts `int`; supports sub-interface options (`point-to-point`) and nested sub-blocks (`pvc`) |
| `[no\|default] ip address <ip> [mask] [opts...]` | `ip_address_statement` | `modifier?`, `address?`, `mask?`, `mode?`, `option*` | Also accepts `addr`; supports CIDR (`10.0.0.1/24`), `secondary`, `dhcp`, `negotiated`, redacted placeholders, and `no ip address` |
| `[no\|default] ipv4 address <ip> [mask] [opts...]` | `ipv4_address_statement` | `modifier?`, `address?`, `mask?`, `mode?`, `option*` | IOS-XR IPv4 interface addressing |
| `[no\|default] ipv6 address <prefix\|ip\|mode> [opts...]` | `ipv6_address_statement` | `modifier?`, `address?`, `mode?`, `option*` | Supports `autoconfig`, `link-local`, `eui-64`, `no ipv6 address` |
| `[no\|default] nameif [<name>]` | `nameif_statement` | `modifier?`, `name?` | ASA interface logical name |
| `[no\|default] security-level [<level>]` | `security_level_statement` | `modifier?`, `level?` | ASA interface security level (0–100) |
| `[no\|default] ip access-group <acl> [dir]` | `ip_access_group_statement` | `modifier?`, `acl`, `direction?` | Named or numbered IPv4 ACL |
| `[no\|default] ipv6 traffic-filter <acl> [dir]` | `ipv6_traffic_filter_statement` | `modifier?`, `acl`, `direction?` | Named IPv6 ACL on interface |
| `[no\|default] ip nat inside\|outside [source static\|list ...] \| pool <name>` | `ip_nat_statement` | `modifier?`, `direction?`, `type?`, `protocol?`, `local_ip?`, `acl?`, `pool?`, `option*` | Interface NAT and global static/dynamic NAT & pools |
| `[no\|default] ip\|ipv6 redirects\|unreachables\|proxy-arp` | `ip_icmp_feature_statement` | `modifier?`, `family`, `feature`, `option*` | L3 interface ICMP/ARP hardening (`no ip redirects`, `no ip unreachables`, `no ip proxy-arp`) |
| `[no\|default] ip\|ipv6 verify [opts...]` | `ip_verify_statement` | `modifier?`, `family`, `option*` | Unicast Reverse Path Forwarding (uRPF) |
| `[no\|default] ip dhcp snooping \| ip arp inspection [opts...]` | `ip_l2_security_statement` | `modifier?`, `feature`, `option*` | L2 switch interface security (`trust`, `limit rate`) |
| `[no\|default] cdp [opts...]` | `cdp_statement` | `modifier?`, `option*` | Global (`no cdp run`) and interface (`no cdp enable`) CDP control |
| `[no\|default] storm-control <traffic> [opts...]` | `storm_control_statement` | `modifier?`, `traffic`, `option*` | L2 broadcast/multicast/unicast storm control |
| `[no\|default] ip helper-address [vrf <vrf>] <ip>` | `ip_helper_address_statement` | `modifier?`, `vrf?`, `address`, `option*` | DHCP relay helper address |
| `[no\|default] ip ospf <pid> area <area> \| <opts...>` | `ip_ospf_statement` | `modifier?`, `process?`, `area?`, `option*` | Interface-level OSPF parameters |
| `[no\|default] service-policy <dir> <policy>` | `service_policy_statement` | `modifier?`, `direction`, `policy`, `option*` | Interface QoS policy binding |
| `[no\|default] vpc <id\|peer-link\|...>` | `vpc_statement` | `modifier?`, `id?`, `option*` | NX-OS vPC membership / peer-link |
| `[no\|default] [ip] vrf forwarding <vrf>` | `vrf_forwarding_statement` | `modifier?`, `vrf` | Both legacy IOS (`ip vrf forwarding`) and modern IOS-XE (`vrf forwarding`) |
| `[no\|default] shutdown` | `shutdown_statement` | `modifier?` | Also accepts `shut` |
| `[no\|default] switchport [mode\|access\|voice\|trunk ...]` | `switchport_statement` | `modifier?`, `mode?`, `action?`, `vlan?`, `vlans?` (`vlan_list`), `option*` | Also accepts `sw`; parses `mode`, `access/voice/native vlan`, `trunk allowed vlan [add\|remove\|except\|all\|none]` with structured `vlan_list` / `vlan_range` |
| `[no\|default] encapsulation <type> [vlan] [opts...]` | `encapsulation_statement` | `modifier?`, `type`, `vlan?`, `option*` | Also accepts `encap` (`dot1Q 100 native`, `ppp`, etc.) |
| `[no\|default] channel-group <id> [opts...]` | `channel_group_statement` | `modifier?`, `group`, `option*` | EtherChannel / Port-channel membership |
| `[no\|default] dialer-list <id> [opts...]` | `dialer_list_statement` | `modifier?`, `group`, `option*` | Top-level dialer-list protocol filters |
| `[no\|default] standby [group] [ip <vip> \| priority <n> \| <opts...>]` | `standby_statement` | `modifier?`, `group?`, `vip?`, `priority?`, `option*` | HSRP configuration with structured VIP & priority |
| `[no\|default] vrrp <group> [ip <vip> \| priority <n> \| <opts...>]` | `vrrp_statement` | `modifier?`, `group`, `vip?`, `priority?`, `option*` | VRRP configuration with structured VIP & priority |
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
| `[no\|default] passive-interface [default\|<if>]` | `passive_interface_statement` | `modifier?`, `interface?` | Inside `router_body` |
| `[no\|default] router-id [<id>]` | `router_id_statement` | `modifier?`, `id?` | Inside `router_body` |
| `[no\|default] ip\|ipv6 prefix-list <name> [seq <n>] permit\|deny <pfx> [ge <n>] [le <n>]` | `prefix_list_statement` | `modifier?`, `family`, `name`, `sequence?`, `action?`, `prefix?`, `ge?`, `le?`, `text?`, `option*` | IPv4 & IPv6 prefix-lists (including `description`) |
| `[no\|default] ip\|ipv6 route [vrf <vrf>] <dest> [<mask>] [<if>] [<next_hop>] [<dist>] [opts...]` | `static_route_statement` | `modifier?`, `family`, `vrf?`, `destination`, `mask?`, `interface?`, `next_hop?`, `distance?`, `option*` | IPv4 (mask or CIDR) and IPv6 static routes with optional VRF |
| `[no\|default] route-map <name> [permit\|deny] [seq]` | `route_map_block` | `modifier?`, `name`, `action?`, `sequence?`, `body?` (`route_map_body`) | Route policy blocks |
| `[no\|default] route-policy <name>` ... `[end-policy]` | `route_policy_block` | `modifier?`, `name`, `option*`, `body?` (`block`) | IOS-XR RPL route-policy blocks (including `end-policy` terminator) |
| `[no\|default] match [args...]` | `match_statement` | `modifier?`, `argument*` | Inside `route_map_body` |
| `[no\|default] set [args...]` | `set_statement` | `modifier?`, `argument*` | Inside `route_map_body` |

---

## 6. Security Configuration (`rules/security.js`)

| CLI Syntax | AST Node | Fields | Notes |
|---|---|---|---|
| `[no\|default] ip access-list standard\|extended <name>` | `access_list_block` | `modifier?`, `family`, `type`, `name`, `body?` (`access_list_body`) | Named IPv4 ACL |
| `[no\|default] ip access-list logging\|log-update [opts...]` | `acl_option_statement` | `modifier?`, `option+` | Global IPv4 ACL logging/update options |
| `[no\|default] ipv6 access-list <name>` | `access_list_block` | `modifier?`, `family`, `name`, `body?` (`access_list_body`) | Named IPv6 ACL |
| `[seq \| sequence <n>] remark [text]` | `acl_remark` | `sequence?`, `text?` (`free_text`) | Inside `access_list_body` |
| `[seq \| sequence <n>] permit\|deny <proto> <src> [src_port] <dst> [dst_port] [opts...]` | `acl_entry` | `sequence?`, `action`, `protocol?`, `source?`, `wildcard?`, `source_port?`, `destination?`, `destination_port?`, `option*`, `argument*` | Inside `access_list_body`; uses `acl_endpoint` (`any`, `host`, `object-group`, IP/wildcard, prefix) and `acl_port_spec` (`eq`/`neq`/`gt`/`lt`/`range`) |
| `[no\|default] access-list <id> [remark\|[std\|ext] permit\|deny] ...` | `numbered_acl_statement` | `modifier?`, `name`, `type?`, `action?`, `protocol?`, `source?`, `wildcard?`, `source_port?`, `destination?`, `destination_port?`, `text?`, `option*`, `argument*` | Supports IOS numbered ACLs and ASA global ACLs with full `acl_endpoint` / `acl_port_spec` parsing |
| `[no\|default] access-group <acl> <dir> [opts...]` | `access_group_statement` | `modifier?`, `acl`, `direction`, `option*` | ASA global ACL-to-interface binding |
| `[no\|default] ssh [opts...]` | `ssh_access_statement` | `modifier?`, `option*` | ASA SSH management access rules |
| `[no\|default] parameter-map [opts...]` | `parameter_map_block` | `modifier?`, `option*`, `body?` (`block`) | Zone-Based Firewall / Inspect parameter-map blocks |
| `[no\|default] object-group <type> <name> [opts...]` | `object_group_block` | `modifier?`, `type`, `name`, `option*`, `body?` (`block`) | IOS, NX-OS, and ASA object-groups |
| `[no\|default] object <type> <name> [opts...]` | `object_block` | `modifier?`, `type`, `name`, `option*`, `body?` (`block`) | ASA `object network` / `object service` blocks |
| `[no\|default] aaa <kind> ...` | `aaa_statement` | `modifier?`, `kind`, `service?`, `protocol?`, `name?`, `option*`, `body?` (`block`) | Covers `new-model`, `authentication`, `authorization`, `accounting`, `group server` blocks, and `session-id` |
| `[no\|default] tacacs server <name> [opts...]` | `tacacs_server_block` | `modifier?`, `name`, `option*`, `body?` (`tacacs_server_body`) | Modern IOS/IOS-XE TACACS+ server definition block |
| `[no\|default] radius server <name> [opts...]` | `radius_server_block` | `modifier?`, `name`, `option*`, `body?` (`tacacs_server_body`) | Modern IOS/IOS-XE RADIUS server definition block (`address`, `key`) |
| `[no\|default] radius-server [opts...]` | `radius_server_statement` | `modifier?`, `option*` | Legacy RADIUS server statements (`radius-server host ... key ...`) |
| `[no\|default] crypto <subsystem> [policy <id> \| transform-set <name>] [opts...]` | `crypto_block` | `modifier?`, `subsystem`, `policy?`, `name?`, `option*`, `body?` (`crypto_body` \| `block`) | Covers `isakmp`/`ikev2`/`ipsec`/`map`/`keyring`/`pki` with structured `crypto_body` (`crypto_encryption_statement`, `crypto_hash_statement`, `crypto_group_statement`, `crypto_authentication_statement`, `crypto_lifetime_statement`, `crypto_psk_statement`, `crypto_address_statement`, `crypto_keyring_statement`, `crypto_protocol_statement`, `pki_enrollment_statement`, `pki_revocation_statement`, `pki_certificate_block`) |

---

## 7. Switching & QoS (`rules/switching_qos.js`)

| CLI Syntax | AST Node | Fields | Notes |
|---|---|---|---|
| `[no\|default] vlan <vlan_list\|word> [opts...]` | `vlan_block` | `modifier?`, `id` (`vlan_list` \| `word`), `option*`, `body?` (`vlan_body`) | Structured `vlan_list` containing `number` and `vlan_range` (`start`, `end`), e.g. `1,10,20-30` |
| `[no\|default] name <name>` | `vlan_name_statement` | `modifier?`, `name` | Inside `vlan_body` |
| `[no\|default] vpc domain <id>` | `vpc_domain_block` | `modifier?`, `id`, `body?` (`block`) | NX-OS vPC domain configuration block |
| `[no\|default] spanning-tree [mode <m> \| vlan <vlan_list> \| <opts...>]` | `spanning_tree_statement` | `modifier?`, `mode?`, `vlans?` (`vlan_list`), `option*` | Global and interface-level Spanning-Tree with structured `vlan_list` / `vlan_range` |
| `[no\|default] flow <kind> <name> [opts...]` | `flow_block` | `modifier?`, `kind`, `name`, `option*`, `body?` (`block`) | NetFlow / Flexible NetFlow (`flow record`, `flow monitor`, `flow exporter`) |
| `[no\|default] class-map <args...>` | `class_map_block` | `modifier?`, `argument+`, `body?` (`block`) | QoS / inspection class-maps |
| `[no\|default] policy-map <name> [opts...]` | `policy_map_block` | `modifier?`, `name`, `option*`, `body?` (`policy_map_body`) | QoS policy-maps |
| `[no\|default] class <name> [opts...]` | `policy_class_block` | `modifier?`, `name`, `option*`, `body?` (`block`) | Nested class blocks inside `policy_map_body` (supports `class type inspect ...`) |

---

## 8. Multi-Dialect & Enterprise Extensions (IOS-XE, NX-OS, IOS-XR, ASA)

### Dedicated Semantic Bodies
- **`vrf_body`** (used by `vrf definition`, `vrf context`, `ip vrf`, `vrf <NAME>`, `evpn`, `vni`): `rd_statement`, `route_target_statement`, `vrf_import_export_statement`, `vni_statement`, `vrf_address_family_block`, `static_route_statement`, `ip_domain_statement`, `ip_name_server_statement`, `ip_pim_statement`, `shutdown_statement`.
- **`route_policy_body`** (IOS-XR RPL inside `route-policy ... end-policy`): `rpl_if_statement` (`if`/`elseif`), `rpl_else_statement`, `rpl_endif_statement`, `rpl_action_statement` (`pass`/`drop`/`done`/`apply`/`delete`/`prepend`), `set_statement`, and `#` comments.
- **`rpl_set_body`** (IOS-XR `prefix-set`, `community-set`, `extcommunity-set`, `as-path-set`, `rd-set` ... `end-set`): `rpl_set_entry` (`value`, `option*`) and `#` comments.
- **`ntp_body`** (IOS-XR `ntp` block): `ntp_entry_statement` (`server`/`peer`/`source`/`access-group`).
- **`object_body`** (ASA/IOS/NX-OS `object` & `object-group`): `object_host_statement`, `object_subnet_statement`, `object_range_statement`, `object_service_statement`, `network_object_statement` (structured `host`/`object`/`address`/`mask`/`prefix`), `service_object_statement`, `port_object_statement`, `protocol_object_statement`, `icmp_object_statement`, `group_object_statement`, `object_entry_statement` (IOS-XE unprefixed IP/protocol entries & NX-OS numbered entries), `nat_statement` (structured `interfaces`/`type`/`real`/`mapped`).
- **`mgmt_body`** (shared by `archive`, `role`, `telemetry`, `ip sla`, `flow`, `control-plane`, `zone-pair`): `service_policy_statement` (supports both `direction` and ZBFW `type`), `archive_path_statement`, `archive_log_block`, `archive_hidekeys_statement`, `logging_statement`, `role_rule_statement`, `telemetry_group_block`, `ip_address_statement`, `sla_icmp_echo_statement`, `sla_frequency_statement`, `match_statement`, `flow_destination_statement`, `flow_transport_statement`, `flow_source_statement`, `flow_record_statement`, `flow_exporter_statement`.
- **`ha_overlay_body`** (shared by NX-OS `hsrp`, `vpc domain`, `member vni`): `hsrp_ip_statement`, `hsrp_priority_statement`, `hsrp_auth_statement`, `mcast_group_statement`, `ingress_replication_statement`, `vpc_peer_keepalive_statement`, `vpc_role_statement`.
- **`policy_class_body`** (inside `policy_class_block`): `zbfw_action_statement` (`inspect`/`drop`/`pass`), `set_statement`.
- **`class_map_body`**: `match_statement`, `description_statement`, optional `end-class-map`.

### Dialect Highlights
- **Routing (`rules/routing.js`)**: `bgp_statement`, `eigrp_statement`, `aggregate_address_statement`, `area_statement` (inline & IOS-XR hierarchical), `router_interface_block`, `router_vrf_block`, `router_template_block`, `router_neighbor_group_block`, `distribute_list_statement`, `auto_cost_statement`, `maximum_paths_statement`, `distance_statement`, `default_information_statement`, `default_metric_statement`, `remote_as_statement`, `update_source_statement`, `send_community_statement`, `timers_statement`, `cost_statement`, `passive_statement`, `router_route_policy_statement`, `use_statement`, `ssm_statement`, `retain_statement`, `inherit_statement`, `max_metric_statement`, `autonomous_system_statement`, `allowas_in_statement`, `default_originate_statement`, `router_auth_statement`, `message_digest_key_statement`, `next_hop_self_statement`, `router_route_map_statement`, `summary_address_statement`, `isis_net_statement`, `isis_type_statement`, `metric_style_statement`, `xr_static_route_statement` (IOS-XR prefix-first static routes), `rpl_set_block`, `mpls_block` (`router_body`), `l2vpn_block`, `multicast_routing_block` (`router_body`), `community_list_statement`, `ip_bgp_community_statement`, `asa_route_statement`, `continue_statement`.
- **NX-OS (`rules/system.js`, `rules/interfaces.js`, `rules/switching_qos.js`, `rules/security.js`)**: `switchname` alias in `hostname_statement`, `ip access-list <NAME>` & `mac access-list <NAME>` in `access_list_block`, `addrgroup` in `acl_endpoint`, `boot_statement`, `system_statement`, `role_block`, `telemetry_block`, `track_block`, `ip_sla_block`, `fabric_statement`, `nv_statement`, `evpn_block`, `ip_pim_statement`, `ip_as_path_statement`, `tacacs_server_statement`, `ip_router_statement`, `ip_forward_statement`, `hsrp_block`, `member_vni_statement`, `udld_statement`, `source_interface_statement`, `load_interval_statement`, `autostate_statement`, `negotiate_statement`, `vn_segment_statement`, `vlan_state_statement`, `vlan_mode_statement`, `line_session_limit_statement`, `line_absolute_timeout_statement`.
- **IOS-XR (`rules/security.js`, `rules/interfaces.js`, `rules/system.js`)**: `#` comments, `ipv4 access-list <NAME>`, `ip|ipv4|ipv6 access-group`, `vrf <NAME>` on interface, `bundle_statement`, `lacp_statement`, `bfd_statement`, `lldp_statement`, `rewrite_statement`, `iface_flow_statement`, `domain_statement`.
- **ASA (`rules/system.js`, `rules/security.js`, `rules/interfaces.js`)**: `ASA Version <ver>`, `failover_statement`, `same_security_traffic_statement`, `nat_statement`, `group_policy_block`, `tunnel_group_block`, `ssh|http|telnet` management rules, `access-list ... line <n>`, `object`/`any4`/`any6` endpoints, `crypto_prf_statement`, `iface_vlan_statement`, `member_interface_statement`, `asa_ospf_statement`, single-line un-delimited `banner`.
- **IOS-XE Enterprise (`rules/security.js`, `rules/interfaces.js`, `rules/system.js`)**: `zone_block`, `zone_pair_block`, `zone_member_statement`, `bfd_template_block`, `device_tracking_block`, `tunnel_statement`, `ip_mtu_statement`, `access_session_statement`, `dot1x_statement`, `iface_crypto_statement`, `crypto_mode_statement`, `crypto_proposal_statement`, `crypto_psk_statement`, `crypto_peer_block`, `ip_bootp_statement`, `ip_gratuitous_arps_statement`, `ip domain-lookup`/`domain-list`.
