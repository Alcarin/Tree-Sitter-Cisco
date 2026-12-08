; ============================================================================
; Cross-Reference & Dead-Config Detection Query
; Captures object definitions (@def.*) and their references (@ref.*) across
; ACLs, VRFs, Route-Maps, Policy-Maps, and Prefix-Lists so downstream tools
; can detect unused ("dead") definitions or broken references.
;
; Usage:
;   npx tree-sitter query examples/queries/references.scm test/fixtures/ios_full_router.cfg
; ============================================================================

; ── Definitions ─────────────────────────────────────────────────────────────

(access_list_block
  name: (_) @def.acl)

(numbered_acl_statement
  name: (_) @def.acl)

(vrf_block
  name: (_) @def.vrf)

(route_map_block
  name: (_) @def.route_map)

(route_policy_block
  name: (_) @def.route_policy)

(prefix_list_statement
  name: (_) @def.prefix_list)

(policy_map_block
  name: (_) @def.policy_map)

(object_group_block
  name: (_) @def.object_group)

(object_block
  name: (_) @def.object)

; ── References ──────────────────────────────────────────────────────────────

(ip_access_group_statement
  acl: (_) @ref.acl)

(ipv6_traffic_filter_statement
  acl: (_) @ref.acl)

(access_group_statement
  acl: (_) @ref.acl)

(line_access_class_statement
  acl: (_) @ref.acl)

(ip_http_statement
  acl: (_) @ref.acl)

(snmp_server_statement
  acl: (_) @ref.acl)

(vrf_forwarding_statement
  vrf: (_) @ref.vrf)

(static_route_statement
  vrf: (_) @ref.vrf)

(ntp_statement
  vrf: (_) @ref.vrf)

(ip_helper_address_statement
  vrf: (_) @ref.vrf)

(ip_name_server_statement
  vrf: (_) @ref.vrf)

(service_policy_statement
  policy: (_) @ref.policy_map)

(acl_endpoint
  group: (_) @ref.object_group)
