/**
 * @file Security configuration semantic rules
 *       (named IPv4/IPv6 access-lists, numbered access-lists, ACL entries & remarks,
 *        object-groups for IOS/ASA/NX-OS, AAA, TACACS+ servers, Crypto).
 */

const { kw } = require('./primitives');

kw('access-list');
kw('standard');
kw('extended');
kw('permit', 'perm');
kw('deny');
kw('remark');
kw('sequence');
kw('any');
kw('any4');
kw('any6');
kw('tcp');
kw('udp');
kw('icmp');
kw('gre');
kw('esp');
kw('eq');
kw('neq');
kw('gt');
kw('lt');
kw('range');
kw('object-group');
kw('object');
kw('addrgroup');
kw('as-path');
kw('tacacs-server');
kw('use-vrf');
kw('deadtime');
kw('parameter-map');
kw('log-update');
kw('aaa');
kw('new-model');
kw('authentication');
kw('authorization');
kw('accounting');
kw('group');
kw('tacacs');
kw('server');
kw('crypto');
kw('pki');
kw('isakmp');
kw('ikev2');
kw('ipsec');
kw('map');
kw('policy');
kw('transform-set');
kw('encryption');
kw('encr');
kw('hash');
kw('integrity');
kw('lifetime');
kw('prf');
kw('proposal');
kw('keyring');
kw('pre-shared-key');
kw('mac');
kw('zone');
kw('zone-pair');
kw('zone-member');
kw('same-security-traffic');
kw('group-policy');
kw('tunnel-group');
kw('subnet');
kw('network-object');
kw('service-object');
kw('port-object');
kw('protocol');
kw('protocol-object');
kw('icmp-object');
kw('group-object');
kw('radius-server');
kw('destination');
kw('static');
kw('dynamic');
kw('local');
kw('remote');
kw('enrollment');
kw('revocation-check');
kw('certificate');
kw('vpn-tunnel-protocol');
kw('default-group-policy');

module.exports = {
  acl_type: $ => choice($._kw_standard, $._kw_extended),

  // Named IPv4 ACL (`ip access-list [standard|extended] <NAME>`), IOS-XR `ipv4 access-list`, and IPv6 ACL
  access_list_block: $ => seq(
    optional(field('modifier', $.modifier)),
    choice(
      seq(
        field('family', alias(seq($._kw_ip), $.address_family)),
        $._kw_access_list,
        choice(
          seq(
            field('type', $.acl_type),
            field('name', choice($.number, $.word))
          ),
          field('name', choice($.number, $.word))
        )
      ),
      seq(
        field('family', alias(seq($._kw_ipv4), $.address_family)),
        $._kw_access_list,
        field('name', choice($.number, $.word)),
        optional($._options)
      ),
      seq(
        field('family', alias(seq($._kw_ipv6), $.address_family)),
        $._kw_access_list,
        choice(
          seq(
            field('type', $.acl_type),
            field('name', choice($.number, $.word))
          ),
          field('name', choice($.number, $.word))
        )
      ),
      seq(
        field('family', alias(seq($._kw_mac), $.address_family)),
        $._kw_access_list,
        choice(
          seq(
            field('type', $.acl_type),
            field('name', choice($.number, $.word))
          ),
          field('name', choice($.number, $.word))
        )
      )
    ),
    $._newline,
    optional(field('body', $.access_list_body))
  ),

  access_list_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.acl_remark,
      $.acl_entry,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  // Numbered / ASA global ACL line: `access-list <ID> [line <N>] remark|permit|deny ...` or block form `access-list <ID> standard|extended`
  numbered_acl_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_access_list,
    field('name', choice($.number, $.word)),
    optional(seq($._kw_line, field('line', $.number))),
    choice(
      seq($._kw_remark, optional(field('text', $.free_text))),
      seq(
        field('type', $.acl_type),
        optional(seq(
          field('action', $.acl_action),
          optional($._acl_entry_body)
        ))
      ),
      seq(
        field('action', $.acl_action),
        optional($._acl_entry_body)
      ),
      seq(
        field('argument', $._argument),
        optional($._arguments)
      )
    ),
    $._newline,
    optional(field('body', $.access_list_body))
  ),

  acl_remark: $ => seq(
    optional(choice(
      field('sequence', $.number),
      seq($._kw_sequence, field('sequence', $.number))
    )),
    $._kw_remark,
    optional(field('text', $.free_text)),
    $._newline
  ),

  acl_action: $ => choice($._kw_permit, $._kw_deny),

  acl_protocol: $ => choice(
    $._kw_ip, $._kw_ipv4, $._kw_ipv6, $._kw_tcp, $._kw_udp, $._kw_icmp, $._kw_gre, $._kw_esp
  ),

  acl_any: $ => choice($._kw_any, $._kw_any4, $._kw_any6),

  acl_port_operator: $ => choice($._kw_eq, $._kw_neq, $._kw_gt, $._kw_lt),

  acl_endpoint: $ => choice(
    $.acl_any,
    seq($._kw_host, field('host', choice($.ipv4_address, $.ipv6_address, $._any_word))),
    seq($._kw_object_group, field('group', $._any_word)),
    seq($._kw_object, field('object', $._any_word)),
    seq($._kw_addrgroup, field('group', $._any_word)),
    seq(field('address', $.ipv4_address), field('wildcard', $.ipv4_address)),
    field('prefix', $.ipv4_prefix),
    field('prefix', $.ipv6_prefix),
    field('address', $.ipv6_address)
  ),

  acl_port_spec: $ => choice(
    seq(
      field('operator', $.acl_port_operator),
      field('port', choice($.number, $._any_word))
    ),
    seq(
      field('operator', alias(seq($._kw_range), $.acl_port_operator)),
      field('start', choice($.number, $._any_word)),
      field('end', choice($.number, $._any_word))
    )
  ),

  _arg_acl_entry_other: $ => choice(
    $.mac_address, $.interface_name, $.quoted_string, $.number, $.word
  ),

  _acl_entry_body: $ => choice(
    // Extended ACL entry: `<proto> <src> [src_port] <dst> [dst_port] [opts...]`
    seq(
      field('protocol', $.acl_protocol),
      field('source', $.acl_endpoint),
      optional(field('source_port', $.acl_port_spec)),
      field('destination', $.acl_endpoint),
      optional(choice(
        seq(field('destination_port', $.acl_port_spec), optional($._options)),
        seq(field('option', $._argument), optional($._options))
      ))
    ),
    // Standard ACL entry: `any | host <addr> | <prefix>`
    seq(
      field('source', choice(
        $.acl_any,
        seq($._kw_host, choice($.ipv4_address, $.ipv6_address, $.word)),
        $.ipv4_prefix,
        $.ipv6_prefix,
        $.ipv6_address
      )),
      optional($._options)
    ),
    // Standard ACL entry: `<ipv4> [<wildcard>] [opts...]`
    seq(
      field('source', $.ipv4_address),
      optional(choice(
        seq(field('wildcard', $.ipv4_address), optional($._options)),
        seq(field('option', $._non_ipv4_arg), optional($._options))
      ))
    ),
    // Fallback for exotic protocols / custom ACL formats
    seq(field('argument', $._arg_acl_entry_other), optional($._arguments))
  ),

  acl_entry: $ => seq(
    optional(choice(
      field('sequence', $.number),
      seq($._kw_sequence, field('sequence', $.number))
    )),
    field('action', $.acl_action),
    optional($._acl_entry_body),
    $._newline
  ),

  acl_option: $ => choice($._kw_logging, $._kw_log_update),

  // `ip access-list logging|log-update ...`
  acl_option_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_access_list,
    field('option', $.acl_option),
    optional($._options),
    $._newline
  ),

  // ASA global `access-group <ACL> <in|out> interface <nameif>`
  access_group_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_access_group,
    field('acl', $._argument),
    field('direction', $._any_word),
    optional($._options),
    $._newline
  ),

  // ASA `ssh|http|telnet <ip> <mask> <nameif>` / `http server enable`
  ssh_access_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    choice($._kw_ssh, $._kw_http, $._kw_telnet),
    optional($._options),
    $._newline
  ),

  nat_type: $ => choice($._kw_static, $._kw_dynamic),

  // ASA Twice NAT & object NAT: `nat (inside,outside) [source] static|dynamic ...`
  nat_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_nat,
    optional(seq(
      field('interfaces', $.word),
      optional(choice(
        seq(
          $._kw_source,
          field('type', $.nat_type),
          field('real', $._argument),
          optional(seq(field('mapped', $._argument), optional($._options)))
        ),
        seq(
          field('type', $.nat_type),
          field('mapped', $._argument),
          optional($._options)
        ),
        seq(field('option', $._argument), optional($._options))
      ))
    )),
    $._newline
  ),

  same_security_traffic_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_same_security_traffic,
    optional($._options),
    $._newline
  ),

  group_policy_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_group_policy,
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.crypto_body))
  ),

  tunnel_group_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_tunnel_group,
    field('name', $._argument),
    optional($._options),
    $._newline,
    optional(field('body', $.crypto_body))
  ),

  vpn_tunnel_protocol_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_vpn_tunnel_protocol,
    repeat1(field('protocol', $._any_word)),
    $._newline
  ),

  default_group_policy_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_default_group_policy,
    field('policy', $._any_word),
    optional($._options),
    $._newline
  ),

  vpn_ikev2_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ikev2,
    optional($._options),
    $._newline
  ),

  // IOS Zone-Based Firewall (ZBFW): `zone security <NAME>`, `zone-pair security <NAME> source <SRC> destination <DST>`
  zone_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_zone,
    field('type', $._any_word),
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.block))
  ),

  zone_pair_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_zone_pair,
    field('type', $.word),
    field('name', $.word),
    optional(choice(
      seq(
        $._kw_source,
        field('source', $.word),
        optional(choice(
          seq($._kw_destination, field('destination', $.word), optional($._options)),
          seq(field('option', $._argument), optional($._options))
        ))
      ),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline,
    optional(field('body', $.mgmt_body))
  ),

  // `parameter-map type inspect|ooo|... <NAME>`
  parameter_map_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_parameter_map,
    optional($._options),
    $._newline,
    optional(field('body', $.block))
  ),

  // `object-group network|service|protocol|icmp-type <NAME> [proto]`
  object_group_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_object_group,
    field('type', $._any_word),
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.object_body))
  ),

  // ASA: `object network|service <NAME>` with indented body (`host`, `subnet`, `nat`, ...)
  object_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_object,
    field('type', $._any_word),
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.object_body))
  ),

  object_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.object_host_statement,
      $.object_subnet_statement,
      $.object_range_statement,
      $.object_service_statement,
      $.network_object_statement,
      $.service_object_statement,
      $.port_object_statement,
      $.protocol_object_statement,
      $.icmp_object_statement,
      $.group_object_statement,
      $.object_entry_statement,
      $.nat_statement,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  object_host_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_host,
    field('address', choice($.ipv4_address, $.ipv6_address, $._any_word)),
    $._newline
  ),

  object_subnet_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_subnet,
    field('address', choice($.ipv4_address, $.ipv4_prefix, $.ipv6_prefix, $._any_word)),
    optional(field('mask', $.ipv4_address)),
    $._newline
  ),

  object_range_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_range,
    field('start', choice($.ipv4_address, $.ipv6_address, $._any_word)),
    field('end', choice($.ipv4_address, $.ipv6_address, $._any_word)),
    $._newline
  ),

  object_service_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_service,
    optional($._options),
    $._newline
  ),

  _arg_netobj_other: $ => choice(
    $.ipv6_address, $.mac_address, $.interface_name, $.quoted_string, $.number, $.word
  ),

  network_object_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_network_object,
    choice(
      seq($._kw_host, field('host', choice($.ipv4_address, $.ipv6_address, $.word)), optional($._options)),
      seq($._kw_object, field('object', $.word), optional($._options)),
      seq(
        field('address', $.ipv4_address),
        optional(choice(
          seq(field('mask', $.ipv4_address), optional($._options)),
          seq(field('option', $._non_ipv4_arg), optional($._options))
        ))
      ),
      seq(field('prefix', choice($.ipv4_prefix, $.ipv6_prefix)), optional($._options)),
      seq(field('option', $._arg_netobj_other), optional($._options))
    ),
    $._newline
  ),

  service_object_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_service_object,
    choice(
      seq($._kw_object, field('object', $.word), optional($._options)),
      seq(field('protocol', $._argument), optional($._options))
    ),
    $._newline
  ),

  // IOS-XE unprefixed (`10.10.0.0 255.255.0.0`, `tcp eq 22`) and NX-OS numbered (`10 host 10.0.0.50`, `20 10.0.0.0/24`) object-group entries
  object_entry_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    choice(
      seq(
        field('sequence', $.number),
        choice(
          seq($._kw_host, field('host', choice($.ipv4_address, $.ipv6_address, $.word)), optional($._options)),
          seq(
            field('address', $.ipv4_address),
            optional(choice(
              seq(field('mask', $.ipv4_address), optional($._options)),
              seq(field('option', $._non_ipv4_arg), optional($._options))
            ))
          ),
          seq(field('prefix', choice($.ipv4_prefix, $.ipv6_prefix)), optional($._options)),
          seq(field('option', $._arg_netobj_other), optional($._options))
        )
      ),
      seq(
        field('address', $.ipv4_address),
        optional(choice(
          seq(field('mask', $.ipv4_address), optional($._options)),
          seq(field('option', $._non_ipv4_arg), optional($._options))
        ))
      ),
      seq(field('prefix', choice($.ipv4_prefix, $.ipv6_prefix)), optional($._options)),
      seq(
        field('protocol', alias(seq(choice($._kw_tcp, $._kw_udp, $._kw_icmp, $._kw_gre, $._kw_esp)), $.acl_protocol)),
        optional(choice(
          seq(field('port', $.acl_port_spec), optional($._options)),
          seq(field('option', $._argument), optional($._options))
        ))
      )
    ),
    $._newline
  ),

  port_object_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_port_object,
    optional($._options),
    $._newline
  ),

  protocol_object_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_protocol_object,
    optional($._options),
    $._newline
  ),

  icmp_object_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_icmp_object,
    optional($._options),
    $._newline
  ),

  group_object_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_group_object,
    field('group', $._any_word),
    $._newline
  ),

  aaa_kind: $ => choice($._kw_authentication, $._kw_authorization, $._kw_accounting),

  // `aaa new-model`, `aaa authentication|authorization|accounting ...`, `aaa group server ...`
  aaa_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_aaa,
    choice(
      seq(
        field('kind', alias(seq($._kw_new_model), $.aaa_kind)),
        $._newline
      ),
      seq(
        field('kind', $.aaa_kind),
        field('service', $.word),
        optional($._options),
        $._newline,
        optional(field('body', $.block))
      ),
      seq(
        field('kind', alias(seq($._kw_group), $.aaa_kind)),
        choice(
          seq(
            $._kw_server,
            field('protocol', $.word),
            field('name', $.word),
            optional($._options),
            $._newline,
            optional(field('body', $.aaa_group_body))
          ),
          seq(
            field('option', $._argument),
            optional($._options),
            $._newline,
            optional(field('body', $.block))
          )
        )
      ),
      seq(
        field('kind', $.word),
        optional($._options),
        $._newline,
        optional(field('body', $.block))
      )
    )
  ),

  aaa_group_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.aaa_server_name_statement,
      $.aaa_source_interface_statement,
      $.source_interface_statement,
      $.use_vrf_statement,
      $.deadtime_statement,
      alias($._aaa_group_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  use_vrf_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_use_vrf,
    field('vrf', $._any_word),
    $._newline
  ),

  deadtime_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_deadtime,
    field('minutes', $.number),
    $._newline
  ),

  ip_as_path_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_as_path,
    optional($._options),
    $._newline
  ),

  tacacs_server_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_tacacs_server,
    optional($._options),
    $._newline
  ),

  _aaa_group_command: $ => choice(
    seq(
      optional(field('modifier', $.modifier)),
      field('name', $.word),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    ),
    seq(
      optional(field('modifier', $.modifier)),
      field('name', alias(choice($._kw_ip, $._kw_ipv6), $.word)),
      field('argument', $._argument),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    )
  ),

  aaa_server_name_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_server,
    choice(
      seq($._kw_name, field('name', $.word), optional($._options)),
      seq(field('address', choice($.ipv4_address, $.ipv6_address)), optional($._options)),
      seq(field('option', $._non_ip_arg), optional($._options))
    ),
    $._newline
  ),

  aaa_protocol: $ => choice($._kw_tacacs, $._kw_radius),

  aaa_source_interface_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('family', alias(seq(choice($._kw_ip, $._kw_ipv6)), $.address_family)),
    field('protocol', $.aaa_protocol),
    $._kw_source_interface,
    field('interface', choice($.interface_name, $._any_word)),
    $._newline
  ),

  // `tacacs server <NAME>` and `radius server <NAME>` (IOS / IOS-XE)
  tacacs_server_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_tacacs,
    $._kw_server,
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.tacacs_server_body))
  ),

  radius_server_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_radius,
    $._kw_server,
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.tacacs_server_body))
  ),

  radius_server_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_radius_server,
    optional($._options),
    $._newline
  ),

  tacacs_server_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.tacacs_address_statement,
      $.tacacs_key_statement,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  tacacs_address_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_address,
    field('family', alias(seq(choice($._kw_ipv4, $._kw_ipv6)), $.address_family)),
    field('address', choice($.ipv4_address, $.ipv6_address, $.word)),
    $._opt_tail
  ),

  tacacs_key_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_key,
    optional($._credential_tail),
    $._newline
  ),

  crypto_subsystem: $ => choice($._kw_isakmp, $._kw_ikev2),

  // `crypto isakmp|ikev2 policy <id>`, `crypto ipsec transform-set <name> ...`, `crypto pki|map ...`
  crypto_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_crypto,
    choice(
      seq(
        field('subsystem', $.crypto_subsystem),
        choice(
          seq(
            $._kw_policy,
            field('policy', choice($.number, $.word)),
            optional($._options),
            $._newline,
            optional(field('body', $.crypto_body))
          ),
          seq(
            field('option', $._argument),
            optional($._options),
            $._newline,
            optional(field('body', $.crypto_body))
          )
        )
      ),
      seq(
        field('subsystem', alias(seq($._kw_ipsec), $.crypto_subsystem)),
        choice(
          seq(
            $._kw_transform_set,
            field('name', $.word),
            optional($._options),
            $._newline,
            optional(field('body', $.crypto_body))
          ),
          seq(
            field('option', $._argument),
            optional($._options),
            $._newline,
            optional(field('body', $.crypto_body))
          )
        )
      ),
      seq(
        field('subsystem', alias(seq(choice($._kw_map, $._kw_keyring, $._kw_pki)), $.crypto_subsystem)),
        optional($._options),
        $._newline,
        optional(field('body', $.crypto_body))
      ),
      seq(
        field('subsystem', $.word),
        optional($._options),
        $._newline,
        optional(field('body', $.block))
      )
    )
  ),

  pki_enrollment_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_enrollment,
    field('kind', $._any_word),
    optional($._options),
    $._newline
  ),

  pki_revocation_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_revocation_check,
    repeat1(field('method', $._any_word)),
    $._newline
  ),

  pki_certificate_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_certificate,
    optional($._options),
    $._newline,
    optional(field('body', $.crypto_body))
  ),

  crypto_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.crypto_encryption_statement,
      $.crypto_hash_statement,
      $.crypto_group_statement,
      $.crypto_authentication_statement,
      $.crypto_lifetime_statement,
      $.crypto_prf_statement,
      $.crypto_mode_statement,
      $.crypto_proposal_statement,
      $.crypto_psk_statement,
      $.crypto_address_statement,
      $.crypto_keyring_statement,
      $.crypto_protocol_statement,
      $.crypto_peer_block,
      $.pki_enrollment_statement,
      $.pki_revocation_statement,
      $.pki_certificate_block,
      $.vpn_tunnel_protocol_statement,
      $.default_group_policy_statement,
      $.vpn_ikev2_statement,
      $.match_statement,
      $.set_statement,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  crypto_encryption_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    choice($._kw_encryption, $._kw_encr),
    field('algorithm', $._any_word),
    optional($._options),
    $._newline
  ),

  crypto_hash_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    choice($._kw_hash, $._kw_integrity),
    field('algorithm', $._any_word),
    optional($._options),
    $._newline
  ),

  crypto_group_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_group,
    field('group', choice($.number, $._any_word)),
    optional($._options),
    $._newline
  ),

  crypto_authentication_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_authentication,
    field('method', $._any_word),
    optional($._options),
    $._newline
  ),

  crypto_lifetime_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_lifetime,
    optional($._options),
    $._newline
  ),

  crypto_prf_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_prf,
    field('algorithm', $._any_word),
    optional($._options),
    $._newline
  ),

  crypto_mode_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_mode,
    field('mode', $._any_word),
    optional($._options),
    $._newline
  ),

  crypto_proposal_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_proposal,
    field('name', $._any_word),
    optional($._options),
    $._newline
  ),

  crypto_side: $ => choice($._kw_local, $._kw_remote),

  crypto_psk_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_pre_shared_key,
    optional(choice(
      seq(
        $._kw_address,
        field('address', choice($.ipv4_address, $.ipv6_address, $.word)),
        optional($._options)
      ),
      seq(field('side', $.crypto_side), optional($._credential_tail)),
      seq($._kw_key, optional($._credential_tail)),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline
  ),

  crypto_address_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_address,
    field('address', choice($.ipv4_address, $.ipv4_prefix, $.ipv6_address, $.ipv6_prefix, $.word)),
    $._opt_tail
  ),

  crypto_keyring_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_keyring,
    choice(
      seq(field('side', $.crypto_side), field('name', $.word), optional($._options)),
      seq(field('name', $.word), optional($._options))
    ),
    $._newline
  ),

  crypto_protocol_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_protocol,
    field('protocol', $._any_word),
    optional($._options),
    $._newline
  ),

  crypto_peer_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_peer,
    field('name', $._argument),
    optional($._options),
    $._newline,
    optional(field('body', $.crypto_body))
  ),
};
