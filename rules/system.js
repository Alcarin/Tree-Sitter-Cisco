/**
 * @file System & Global Configuration semantic rules
 *       (version, hostname, banner, username, enable, logging, ntp, snmp-server,
 *        vrf, line, description).
 */

const { kw } = require('./primitives');

kw('version');
kw('asa');
kw('failover');
kw('hostname', 'host', 'switchname');
kw('banner');
kw('username', 'user');
kw('privilege', 'priv');
kw('enable');
kw('service');
kw('feature');
kw('clock');
kw('errdisable');
kw('key');
kw('chain');
kw('key-string');
kw('ssh');
kw('http');
kw('cef');
kw('source-route');
kw('telnet');
kw('ftp');
kw('tftp');
kw('radius');
kw('dhcp');
kw('pool');
kw('default-router');
kw('dns-server');
kw('name-server');
kw('domain');
kw('domain-name');
kw('domain-lookup');
kw('domain-list');
kw('bootp');
kw('gratuitous-arps');
kw('role');
kw('rule');
kw('telemetry');
kw('destination-group');
kw('vstack');
kw('path');
kw('log');
kw('hidekeys');
kw('icmp-echo');
kw('frequency');
kw('auth');
kw('dns');
kw('forward-protocol');
kw('unicast-routing');
kw('security');
kw('boot-start-marker');
kw('boot-end-marker');
kw('boot');
kw('system');
kw('track');
kw('sla');
kw('fabric');
kw('nv');
kw('evpn');
kw('pim');
kw('bfd-template');
kw('device-tracking');
kw('archive');
kw('redundancy');
kw('control-plane');
kw('license');
kw('memory');
kw('scheduler');
kw('configuration');
kw('end');
kw('secret');
kw('password');
kw('logging');
kw('host');
kw('buffered');
kw('source-interface');
kw('ntp');
kw('server');
kw('peer');
kw('source');
kw('snmp-server');
kw('community');
kw('ro');
kw('rw');
kw('location');
kw('contact');
kw('trap-source');
kw('secure-server');
kw('tls-version');
kw('vrf');
kw('definition');
kw('rd');
kw('route-target');
kw('vni');
kw('import');
kw('export');
kw('line');
kw('description', 'desc');
kw('exec-timeout');
kw('session-timeout');
kw('session-limit');
kw('absolute-timeout');
kw('exec');
kw('transport');
kw('login');
kw('access-class');

module.exports = {
  version_statement: $ => seq(
    optional($._kw_asa),
    $._kw_version,
    field('version', $._argument),
    optional($._options),
    $._newline
  ),

  failover_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_failover,
    optional($._options),
    $._newline
  ),

  hostname_statement: $ => seq(
    $._kw_hostname,
    field('name', $._any_word),
    $._newline
  ),

  banner_block: $ => seq(
    $._kw_banner,
    field('type', $._any_word),
    choice(
      seq(
        $.banner_delimiter,
        optional(field('body', $.banner_body)),
        $.banner_delimiter
      ),
      field('body', $.free_text)
    ),
    $._newline
  ),

  description_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_description,
    optional(field('text', $.free_text)),
    $._newline
  ),

  auth_type: $ => choice($._kw_secret, $._kw_password),

  _user_credential: $ => seq(
    field('auth_type', $.auth_type),
    optional(choice(
      seq(
        field('encryption', $.number),
        optional(seq(
          field('value', $._argument),
          optional($._options)
        ))
      ),
      seq(field('option', $._arg_no_number), optional($._options))
    ))
  ),

  username_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_username,
    field('name', $.word),
    optional(choice(
      seq(
        $._kw_privilege,
        field('privilege', $.number),
        optional(choice(
          $._user_credential,
          seq(field('option', $._argument), optional($._options))
        ))
      ),
      $._user_credential,
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline
  ),

  // `enable secret [5|9] [<hash>]`, `enable password [7] [<pass>]`
  enable_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_enable,
    field('kind', choice($.auth_type, $.word)),
    optional(choice(
      seq(
        field('encryption', $.number),
        optional(seq(
          field('value', $._argument),
          optional($._options)
        ))
      ),
      seq(field('option', $._arg_no_number), optional($._options))
    )),
    $._newline
  ),

  // `service password-encryption`, `service timestamps ...`, `no service pad`
  service_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_service,
    field('name', $._any_word),
    optional($._options),
    $._newline
  ),

  // NX-OS: `feature bgp`, `feature vpc`, `feature nv overlay`
  feature_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_feature,
    field('name', $._any_word),
    optional($._options),
    $._newline
  ),

  // `clock timezone GMT 0 0`, `clock summer-time ...`
  clock_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_clock,
    field('kind', $._any_word),
    optional($._options),
    $._newline
  ),

  // `errdisable recovery cause udld`, `errdisable recovery interval 300`
  errdisable_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_errdisable,
    field('action', $._any_word),
    optional($._options),
    $._newline
  ),

  // `key chain <NAME>` with indented `key <N>` / `key-string ...`
  key_chain_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_key,
    $._kw_chain,
    field('name', $._any_word),
    $._newline,
    optional(field('body', $.key_chain_body))
  ),

  key_chain_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.key_block,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  key_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_key,
    field('id', $.number),
    $._newline,
    optional(field('body', $.key_body))
  ),

  key_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.key_string_statement,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  key_string_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_key_string,
    optional($._credential_tail),
    $._newline
  ),

  // `ip ssh version 2`, `ip ssh source-interface Loopback0`, `ip ssh ...`
  ip_ssh_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_ssh,
    choice(
      seq($._kw_version, field('version', choice($.number, $.word)), optional($._options)),
      seq($._kw_source_interface, field('interface', choice($.interface_name, $.word)), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    ),
    $._newline
  ),

  // `ip dhcp pool <NAME>` and `ipv6 dhcp pool <NAME>` with indented body
  ip_dhcp_pool_block: $ => seq(
    optional(field('modifier', $.modifier)),
    field('family', alias(seq(choice($._kw_ip, $._kw_ipv6)), $.address_family)),
    $._kw_dhcp,
    $._kw_pool,
    field('name', $.word),
    $._newline,
    optional(field('body', $.dhcp_pool_body))
  ),

  dhcp_pool_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.dhcp_network_statement,
      $.dhcp_default_router_statement,
      $.dhcp_dns_server_statement,
      $.dhcp_domain_name_statement,
      $.dhcp_address_statement,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  dhcp_network_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_network,
    field('network', choice($.ipv4_prefix, $.ipv4_address, $._any_word)),
    optional($._options),
    $._newline
  ),

  dhcp_default_router_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_default_router,
    repeat1(field('address', choice($.ipv4_address, $._any_word))),
    $._newline
  ),

  dhcp_dns_server_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_dns_server,
    repeat1(field('server', $._argument)),
    $._newline
  ),

  dhcp_domain_name_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_domain_name,
    field('name', $._any_word),
    $._newline
  ),

  dhcp_address_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_address,
    optional($._options),
    $._newline
  ),

  // `ip name-server [vrf <VRF>] <IP|HOST>...`
  ip_name_server_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_name_server,
    choice(
      seq($._kw_vrf, field('vrf', $.word), repeat1(field('server', $._argument))),
      seq(field('server', $._argument), repeat(field('server', $._argument)))
    ),
    $._newline
  ),

  // IOS-XR global `domain name ...`
  domain_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_domain,
    optional($._options),
    $._newline
  ),

  // `ip domain name example.com`, `ip domain lookup`, `ip domain-name`, `ip domain-lookup`, `ip domain-list`
  ip_domain_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    choice(
      seq($._kw_domain, field('kind', $._any_word), optional($._options)),
      seq($._kw_domain_name, field('name', $._any_word), optional($._options)),
      seq($._kw_domain_lookup, optional($._options)),
      seq($._kw_domain_list, field('name', $._any_word), optional($._options))
    ),
    $._newline
  ),

  // CIS IOS hardening: `no ip bootp server`, `no ip gratuitous-arps`, `no vstack` (Smart Install)
  ip_bootp_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_bootp,
    optional($._options),
    $._newline
  ),

  ip_gratuitous_arps_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_gratuitous_arps,
    optional($._options),
    $._newline
  ),

  vstack_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_vstack,
    optional($._options),
    $._newline
  ),

  // NX-OS RBAC: `role name <NAME>`
  role_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_role,
    optional(choice(
      seq($._kw_name, field('name', $.word), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline,
    optional(field('body', $.mgmt_body))
  ),

  role_rule_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_rule,
    field('id', $.number),
    field('action', $.acl_action),
    optional($._options),
    $._newline
  ),

  // Streaming Telemetry (NX-OS / IOS-XE)
  telemetry_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_telemetry,
    optional($._options),
    $._newline,
    optional(field('body', $.mgmt_body))
  ),

  telemetry_group_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_destination_group,
    field('id', choice($.number, $._any_word)),
    optional($._options),
    $._newline,
    optional(field('body', $.mgmt_body))
  ),

  // Shared body for archive, role, telemetry, ip sla, flow, control-plane, and zone-pair blocks
  mgmt_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.service_policy_statement,
      $.archive_path_statement,
      $.archive_log_block,
      $.archive_hidekeys_statement,
      $.logging_statement,
      $.role_rule_statement,
      $.telemetry_group_block,
      $.ip_address_statement,
      $.sla_icmp_echo_statement,
      $.sla_frequency_statement,
      $.match_statement,
      $.flow_destination_statement,
      $.flow_transport_statement,
      $.flow_source_statement,
      $.flow_record_statement,
      $.flow_exporter_statement,
      alias($._mgmt_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  _mgmt_command: $ => choice(
    seq(
      optional(field('modifier', $.modifier)),
      field('name', $.word),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    ),
    seq(
      optional(field('modifier', $.modifier)),
      field('name', alias($._kw_ip, $.word)),
      field('argument', $._argument),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    )
  ),

  // `ip http server`, `ip http secure-server`, `ip http access-class <ACL>`,
  // `ip http authentication <method> ...`, `ip http tls-version <ver>`
  http_feature: $ => choice($._kw_server, $._kw_secure_server),

  mgmt_protocol: $ => choice($._kw_telnet, $._kw_ftp, $._kw_tftp, $._kw_tacacs, $._kw_radius),

  ip_http_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_http,
    choice(
      field('feature', $.http_feature),
      seq($._kw_access_class, field('acl', $._argument), optional($._options)),
      seq($._kw_authentication, field('method', $.word), optional($._options)),
      seq($._kw_tls_version, field('version', $.word), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    ),
    $._newline
  ),

  // `ip cef`, `ipv6 cef`
  ip_cef_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('family', alias(seq(choice($._kw_ip, $._kw_ipv6)), $.address_family)),
    $._kw_cef,
    optional($._options),
    $._newline
  ),

  // `no ip source-route`, `no ipv6 source-route`
  ip_source_route_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('family', alias(seq(choice($._kw_ip, $._kw_ipv6)), $.address_family)),
    $._kw_source_route,
    optional($._options),
    $._newline
  ),

  // `ip icmp rate-limit ...`, `ipv6 icmp error-interval ...`
  ip_icmp_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('family', alias(seq(choice($._kw_ip, $._kw_ipv6)), $.address_family)),
    $._kw_icmp,
    optional($._options),
    $._newline
  ),

  // `ip telnet|ftp|tftp|tacacs|radius source-interface <IF>` (or other options)
  ip_mgmt_service_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    field('protocol', $.mgmt_protocol),
    choice(
      seq($._kw_source_interface, field('interface', choice($.interface_name, $.word)), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    ),
    $._newline
  ),

  // `ip dns view default` (optional block)
  ip_dns_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_dns,
    optional($._options),
    $._newline,
    optional(field('body', $.block))
  ),

  // `ip forward-protocol nd`
  ip_forward_protocol_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_forward_protocol,
    optional($._options),
    $._newline
  ),

  // `ipv6 unicast-routing`
  ipv6_unicast_routing_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ipv6,
    $._kw_unicast_routing,
    $._newline
  ),

  // Global `login block-for ...`, `login delay ...`, `login on-failure log`, etc.
  login_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_login,
    optional($._options),
    $._newline
  ),

  // `security authentication ...`, `security passwords min-length ...`
  security_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_security,
    field('category', $._any_word),
    optional($._options),
    $._newline
  ),

  boot_marker_statement: $ => seq(
    choice($._kw_boot_start_marker, $._kw_boot_end_marker),
    $._newline
  ),

  archive_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_archive,
    optional($._options),
    $._newline,
    optional(field('body', $.mgmt_body))
  ),

  archive_path_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_path,
    field('url', $._argument),
    optional($._options),
    $._newline
  ),

  archive_log_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_log,
    optional($._options),
    $._newline,
    optional(field('body', $.mgmt_body))
  ),

  archive_hidekeys_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_hidekeys,
    $._newline
  ),

  redundancy_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_redundancy,
    optional($._options),
    $._newline,
    optional(field('body', $.block))
  ),

  control_plane_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_control_plane,
    optional($._options),
    $._newline,
    optional(field('body', $.mgmt_body))
  ),

  license_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_license,
    field('kind', $._any_word),
    optional($._options),
    $._newline
  ),

  memory_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_memory,
    field('kind', $._any_word),
    optional($._options),
    $._newline
  ),

  scheduler_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_scheduler,
    field('kind', $._any_word),
    optional($._options),
    $._newline
  ),

  configuration_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_configuration,
    field('kind', $._any_word),
    optional($._options),
    $._newline
  ),

  end_statement: $ => seq(
    $._kw_end,
    $._newline
  ),

  // `logging host <ip> ...`, `logging source-interface <if>`, `logging buffered ...`, `logging <ip>`, etc.
  logging_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_logging,
    choice(
      seq(
        $._kw_host,
        field('host', $._argument),
        optional($._options)
      ),
      seq(
        $._kw_source_interface,
        field('interface', choice($.interface_name, $.word)),
        optional($._options)
      ),
      seq(
        $._kw_buffered,
        optional($._options)
      ),
      seq(
        field('host', choice($.ipv4_address, $.ipv6_address)),
        optional($._options)
      ),
      seq(
        field('option', $._non_ip_arg),
        optional($._options)
      )
    ),
    $._newline
  ),

  ntp_kind: $ => choice($._kw_server, $._kw_peer),

  snmp_access: $ => choice($._kw_ro, $._kw_rw),

  // `ntp server [vrf <vrf>] <host> [opts...]`, `ntp peer ...`, `ntp source <if>`, `ntp <opts...>`, or IOS-XR `ntp` block
  ntp_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ntp,
    optional(choice(
      seq(
        field('kind', $.ntp_kind),
        choice(
          seq($._kw_vrf, field('vrf', $.word), field('target', $._argument), optional($._options)),
          seq(field('target', $._argument), optional($._options))
        )
      ),
      seq(
        $._kw_source,
        field('interface', choice($.interface_name, $.word)),
        optional($._options)
      ),
      seq(
        field('option', $._argument),
        optional($._options)
      )
    )),
    $._newline,
    optional(field('body', $.ntp_body))
  ),

  ntp_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.ntp_entry_statement,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  ntp_entry_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('kind', alias(seq(choice($._kw_server, $._kw_peer, $._kw_source, $._kw_access_group)), $.ntp_kind)),
    $._opt_tail
  ),

  // `snmp-server community|group|user|host|location|contact|trap-source|enable ...`
  snmp_server_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_snmp_server,
    choice(
      seq(
        $._kw_community,
        field('community', $._argument),
        optional(choice(
          seq(
            field('access', $.snmp_access),
            optional(seq(field('acl', choice($.number, $.word)), optional($._options)))
          ),
          seq(field('option', $._argument), optional($._options))
        ))
      ),
      seq(
        $._kw_group,
        field('group', $.word),
        field('version', $.word),
        optional(seq(field('security_level', $.word), optional($._options)))
      ),
      seq(
        $._kw_username,
        field('user', $.word),
        field('group', $.word),
        field('version', $.word),
        optional(choice(
          seq(
            $._kw_auth,
            field('auth_protocol', $.word),
            field('auth_key', $._argument),
            optional($._options)
          ),
          seq(field('option', $._argument), optional($._options))
        ))
      ),
      seq(
        $._kw_host,
        choice(
          seq(field('host', choice($.ipv4_address, $.ipv6_address)), optional($._options)),
          seq(
            field('interface', $.word),
            optional(choice(
              seq(field('host', choice($.ipv4_address, $.ipv6_address)), optional($._options)),
              seq(field('option', $._non_ip_arg), optional($._options))
            ))
          )
        )
      ),
      seq(
        $._kw_location,
        optional(field('text', $.free_text))
      ),
      seq(
        $._kw_contact,
        optional(field('text', $.free_text))
      ),
      seq(
        $._kw_trap_source,
        field('interface', choice($.interface_name, $.word)),
        optional($._options)
      ),
      seq(
        $._kw_enable,
        optional($._options)
      ),
      seq(
        field('option', $._argument),
        optional($._options)
      )
    ),
    $._newline
  ),

  // `vrf definition <NAME>` (IOS-XE/IOS), `vrf context <NAME>` (NX-OS), `ip vrf <NAME>` (IOS legacy), `vrf <NAME>` (IOS-XR)
  vrf_block: $ => seq(
    optional(field('modifier', $.modifier)),
    optional($._kw_ip),
    $._kw_vrf,
    choice(
      seq(
        field('kind', alias(seq($._kw_definition), $.vrf_kind)),
        field('name', $.word)
      ),
      seq(
        field('kind', $.word),
        optional($._arguments)
      )
    ),
    $._newline,
    optional(field('body', $.vrf_body))
  ),

  vrf_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.rd_statement,
      $.route_target_statement,
      $.vrf_import_export_statement,
      $.vni_statement,
      $.vrf_address_family_block,
      $.router_exit_statement,
      $.static_route_statement,
      $.ip_domain_statement,
      $.ip_name_server_statement,
      $.ip_pim_statement,
      $.shutdown_statement,
      alias($._vrf_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  _vrf_command: $ => choice(
    seq(
      optional(field('modifier', $.modifier)),
      field('name', $.word),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    ),
    seq(
      optional(field('modifier', $.modifier)),
      field('name', alias($._kw_ip, $.word)),
      field('argument', $._argument),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    ),
    seq(
      optional(field('modifier', $.modifier)),
      field('name', alias($._kw_ipv6, $.word)),
      field('argument', $._argument),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    )
  ),

  rd_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_rd,
    field('value', $._argument),
    $._newline
  ),

  route_target_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_route_target,
    field('direction', $._any_word),
    field('target', $._argument),
    optional($._options),
    $._newline
  ),

  route_target_direction: $ => choice($._kw_import, $._kw_export),

  vrf_import_export_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('direction', $.route_target_direction),
    optional($._options),
    $._newline,
    optional(field('body', $.block))
  ),

  vni_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_vni,
    field('id', choice($.number, $._any_word)),
    optional($._options),
    $._newline,
    optional(field('body', $.vrf_body))
  ),

  system_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_system,
    optional($._options),
    $._newline,
    optional(field('body', $.block))
  ),

  boot_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_boot,
    optional($._options),
    $._newline
  ),

  track_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_track,
    field('id', choice($.number, $._any_word)),
    optional($._options),
    $._newline,
    optional(field('body', $.block))
  ),

  _non_ip_arg: $ => choice(
    $.ipv4_prefix, $.ipv6_prefix, $.mac_address,
    $.interface_name, $.quoted_string, $.number, $._any_word
  ),

  ip_sla_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_sla,
    optional($._options),
    $._newline,
    optional(field('body', $.mgmt_body))
  ),

  sla_icmp_echo_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_icmp_echo,
    field('target', choice($.ipv4_address, $.ipv6_address, $.word)),
    optional(choice(
      seq($._kw_source_interface, field('interface', choice($.interface_name, $.word)), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline
  ),

  sla_frequency_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_frequency,
    field('seconds', $.number),
    $._newline
  ),

  fabric_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_fabric,
    optional($._options),
    $._newline
  ),

  nv_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_nv,
    optional($._options),
    $._newline
  ),

  evpn_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_evpn,
    optional($._options),
    $._newline,
    optional(field('body', $.vrf_body))
  ),

  ip_pim_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_pim,
    optional($._options),
    $._newline
  ),

  bfd_template_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_bfd_template,
    optional($._options),
    $._newline,
    optional(field('body', $.block))
  ),

  device_tracking_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_device_tracking,
    optional($._options),
    $._newline,
    optional(field('body', $.block))
  ),

  vrf_address_family_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_address_family,
    field('family', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.vrf_body))
  ),

  // `line con 0`, `line vty 0 4`, `line aux 0`, `line 2`, `line 0/0/13`, `line 0/0/0 0/0/12`, NX-OS `line console`/`line vty`
  line_block: $ => seq(
    $._kw_line,
    choice(
      seq(
        field('type', $._any_word),
        optional(seq(
          field('start', choice($.number, $._any_word)),
          optional(field('end', choice($.number, $._any_word)))
        ))
      ),
      seq(
        field('start', $.number),
        optional(field('end', choice($.number, $._any_word)))
      )
    ),
    $._newline,
    optional(field('body', $.line_body))
  ),

  line_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.line_exec_timeout_statement,
      $.line_session_timeout_statement,
      $.line_session_limit_statement,
      $.line_absolute_timeout_statement,
      $.line_exec_statement,
      $.line_password_statement,
      $.line_transport_statement,
      $.line_login_statement,
      $.line_access_class_statement,
      $.logging_statement,
      $.description_statement,
      alias($._line_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  _line_command: $ => choice(
    seq(
      optional(field('modifier', $.modifier)),
      field('name', $.word),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    ),
    seq(
      optional(field('modifier', $.modifier)),
      field('name', alias($._kw_ipv6, $.word)),
      field('argument', $._argument),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    )
  ),

  line_login_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_login,
    optional($._options),
    $._newline
  ),

  line_session_limit_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_session_limit,
    optional(field('limit', $.number)),
    $._newline
  ),

  line_absolute_timeout_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_absolute_timeout,
    optional(field('minutes', $.number)),
    $._newline
  ),

  line_access_class_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    optional(field('family', alias(seq($._kw_ipv6), $.address_family))),
    $._kw_access_class,
    field('acl', $._argument),
    optional(seq(
      field('direction', $._any_word),
      optional($._options)
    )),
    $._newline
  ),

  line_exec_timeout_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_exec_timeout,
    optional(seq(
      field('minutes', $.number),
      optional(field('seconds', $.number))
    )),
    $._newline
  ),

  line_session_timeout_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_session_timeout,
    optional(seq(field('minutes', $.number), optional($._options))),
    $._newline
  ),

  line_exec_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_exec,
    $._newline
  ),

  line_password_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_password,
    optional($._credential_tail),
    $._newline
  ),

  line_transport_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_transport,
    field('direction', $._any_word),
    repeat(field('protocol', $._any_word)),
    $._newline
  ),
};
