; ============================================================================
; Security & CIS Benchmark Audit Query
; Surfaces high-value hardening targets: cleartext/type-7 secrets,
; HTTP/HTTPS server, SNMP communities & SNMPv3, VTY transport/ACLs/passwords,
; interface ICMP/CDP/uRPF hardening, and crypto algorithms.
;
; Usage:
;   npx tree-sitter query examples/queries/security_audit.scm test/fixtures/ios_full_router.cfg
; ============================================================================

; Credential & Encryption Exposure
(enable_statement
  encryption: (_)? @audit.enable_enc
  value: (_)? @audit.enable_val) @audit.enable

(username_statement
  name: (_) @audit.username
  privilege: (_)? @audit.privilege
  encryption: (_)? @audit.user_enc) @audit.user

(tacacs_key_statement
  encryption: (_)? @audit.tacacs_key_enc) @audit.tacacs_key

(key_string_statement
  encryption: (_)? @audit.key_string_enc) @audit.key_string

; HTTP / HTTPS Management Plane
(ip_http_statement
  modifier: (_)? @audit.http_modifier
  acl: (_)? @audit.http_acl
  method: (_)? @audit.http_auth
  version: (_)? @audit.http_tls) @audit.http

; SNMPv2c (RO/RW + ACL) & SNMPv3
(snmp_server_statement
  community: (_) @audit.snmp_community
  acl: (_)? @audit.snmp_acl) @audit.snmp_v2c

(snmp_server_statement
  group: (_) @audit.snmp_v3_group
  version: (_) @audit.snmp_v3_version
  security_level: (_)? @audit.snmp_v3_sec) @audit.snmp_v3

; VTY / Console Line Security
(line_block
  type: (_)? @audit.line_type
  start: (_) @audit.line_start
  end: (_)? @audit.line_end
  body: (line_body
    [
      (line_transport_statement
        direction: (_) @audit.line_transport_dir
        protocol: (_) @audit.line_transport_proto)
      (line_access_class_statement
        acl: (_) @audit.line_acl
        direction: (_)? @audit.line_acl_dir)
      (line_password_statement
        encryption: (_)? @audit.line_pass_enc)
      (line_exec_timeout_statement
        minutes: (_)? @audit.line_timeout_min)
    ]))

; Interface Hardening (ICMP redirects/unreachables/proxy-arp, uRPF, CDP)
(ip_icmp_feature_statement
  modifier: (_)? @audit.icmp_modifier) @audit.icmp_feature

(ip_verify_statement) @audit.urpf

(cdp_statement
  modifier: (_)? @audit.cdp_modifier) @audit.cdp

; Crypto Algorithms (detect weak ciphers/hashes/DH groups)
(crypto_encryption_statement
  algorithm: (_) @audit.crypto_enc)

(crypto_hash_statement
  algorithm: (_) @audit.crypto_hash)

(crypto_group_statement
  group: (_) @audit.crypto_dh_group)
