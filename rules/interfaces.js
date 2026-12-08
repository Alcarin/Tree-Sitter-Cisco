/**
 * @file Interface configuration semantic rules
 *       (interface block, IPv4/IPv6 addressing, shutdown, switchport,
 *        VRF forwarding, access-group, HSRP/standby, channel-group, L1/L2 params).
 */

const { kw } = require('./primitives');

kw('interface', 'int');
kw('ipv4');
kw('address', 'addr');
kw('nameif');
kw('security-level');
kw('shutdown', 'shut');
kw('switchport', 'sw');
kw('mode');
kw('access');
kw('trunk');
kw('voice');
kw('allowed');
kw('native');
kw('add');
kw('remove');
kw('except');
kw('all');
kw('none');
kw('access-group');
kw('traffic-filter');
kw('nat');
kw('inside');
kw('outside');
kw('helper-address');
kw('ospf');
kw('service-policy');
kw('redirects');
kw('unreachables');
kw('proxy-arp');
kw('verify');
kw('cdp');
kw('snooping');
kw('arp');
kw('inspection');
kw('storm-control');
kw('virtual-reassembly');
kw('nbar');
kw('hold-queue');
kw('ppp');
kw('dialer');
kw('dialer-group');
kw('encapsulation', 'encap');
kw('channel-group');
kw('dialer-list');
kw('standby');
kw('mtu');
kw('bandwidth');
kw('speed');
kw('duplex');
kw('forwarding');
kw('member');
kw('bundle');
kw('lacp');
kw('bfd');
kw('rewrite');
kw('lldp');
kw('hsrp');
kw('udld');
kw('forward');
kw('load-interval');
kw('autostate');
kw('negotiate');
kw('member-interface');
kw('tunnel');
kw('protection');
kw('access-session');
kw('dot1x');
kw('list');
kw('priority');
kw('vrrp');
kw('port-security');
kw('type');
kw('mcast-group');
kw('ingress-replication');
kw('host-reachability');

module.exports = {
  interface_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_interface,
    field('name', choice($.interface_name, $._any_word)),
    optional($._options),
    $._newline,
    optional(field('body', $.interface_body))
  ),

  interface_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.nameif_statement,
      $.security_level_statement,
      $.ip_address_statement,
      $.ipv4_address_statement,
      $.ipv6_address_statement,
      $.ip_access_group_statement,
      $.ipv6_traffic_filter_statement,
      $.ip_nat_statement,
      $.ip_icmp_feature_statement,
      $.ip_verify_statement,
      $.ip_l2_security_statement,
      $.ip_flow_statement,
      $.ip_virtual_reassembly_statement,
      $.ip_nbar_statement,
      $.ipv6_enable_statement,
      $.ipv6_dhcp_statement,
      $.ip_helper_address_statement,
      $.ip_ospf_statement,
      $.ip_router_statement,
      $.ip_forward_statement,
      $.ip_pim_statement,
      $.ip_mtu_statement,
      $.vrf_forwarding_statement,
      $.shutdown_statement,
      $.switchport_statement,
      $.spanning_tree_statement,
      $.cdp_statement,
      $.lldp_statement,
      $.storm_control_statement,
      $.bundle_statement,
      $.lacp_statement,
      $.bfd_statement,
      $.rewrite_statement,
      $.iface_flow_statement,
      $.hsrp_block,
      $.vrrp_statement,
      $.member_vni_statement,
      $.host_reachability_statement,
      $.member_interface_statement,
      $.iface_vlan_statement,
      $.asa_ospf_statement,
      $.udld_statement,
      $.fabric_statement,
      $.source_interface_statement,
      $.load_interval_statement,
      $.autostate_statement,
      $.negotiate_statement,
      $.tunnel_statement,
      $.zone_member_statement,
      $.access_session_statement,
      $.dot1x_statement,
      $.iface_crypto_statement,
      $.hold_queue_statement,
      $.ppp_statement,
      $.dialer_statement,
      $.vpc_statement,
      $.encapsulation_statement,
      $.service_policy_statement,
      $.channel_group_statement,
      $.standby_statement,
      $.mtu_statement,
      $.bandwidth_statement,
      $.speed_statement,
      $.duplex_statement,
      alias($._interface_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  // Conflict-free fallback inside interface_body (handles `ip accounting`, `pvc`, etc.)
  _interface_command: $ => choice(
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
      choice(
        seq(field('argument', $._argument), optional($._arguments)),
        seq(
          field('argument', alias($._kw_vrf, $.word)),
          optional(seq(field('argument', $._argument), optional($._arguments)))
        ),
        seq(
          field('argument', alias($._kw_dhcp, $.word)),
          optional(seq(field('argument', $._argument), optional($._arguments)))
        ),
        seq(
          field('argument', alias($._kw_arp, $.word)),
          optional(seq(field('argument', $._argument), optional($._arguments)))
        )
      ),
      $._newline,
      optional(field('body', $.block))
    ),
    seq(
      optional(field('modifier', $.modifier)),
      field('name', alias($._kw_ipv4, $.word)),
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

  _non_ipv4_arg: $ => choice(
    $.ipv4_prefix, $.ipv6_prefix, $.ipv6_address,
    $.mac_address, $.interface_name, $.quoted_string, $.number, $._any_word
  ),

  _non_ipv4_or_prefix_arg: $ => choice(
    $.ipv6_prefix, $.ipv6_address,
    $.mac_address, $.interface_name, $.quoted_string, $.number, $._any_word
  ),

  _non_ipv6_arg: $ => choice(
    $.ipv4_prefix, $.ipv4_address,
    $.mac_address, $.interface_name, $.quoted_string, $.number, $._any_word
  ),

  ip_address_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_address,
    optional(choice(
      seq(field('address', $.ipv4_prefix), optional($._options)),
      seq(
        field('address', $.ipv4_address),
        optional(choice(
          seq(field('mask', $.ipv4_address), optional($._options)),
          seq(field('option', $._non_ipv4_arg), optional($._options))
        ))
      ),
      seq(field('mode', $._non_ipv4_or_prefix_arg), optional($._options))
    )),
    $._newline
  ),

  // IOS-XR: `ipv4 address <ip> <mask>` or `ipv4 address <ip/cidr>`
  ipv4_address_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ipv4,
    $._kw_address,
    optional(choice(
      seq(field('address', $.ipv4_prefix), optional($._options)),
      seq(
        field('address', $.ipv4_address),
        optional(choice(
          seq(field('mask', $.ipv4_address), optional($._options)),
          seq(field('option', $._non_ipv4_arg), optional($._options))
        ))
      ),
      seq(field('mode', $._non_ipv4_or_prefix_arg), optional($._options))
    )),
    $._newline
  ),

  // ASA: `nameif outside`
  nameif_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_nameif,
    optional(field('name', $._any_word)),
    $._newline
  ),

  // ASA: `security-level 0`
  security_level_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_security_level,
    optional(field('level', $.number)),
    $._newline
  ),

  // NX-OS: `vpc 10`, `vpc peer-link`
  vpc_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_vpc,
    optional(choice(
      seq(field('id', $.number), optional($._options)),
      seq(field('option', $._arg_no_number), optional($._options))
    )),
    $._newline
  ),

  ipv6_address_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ipv6,
    $._kw_address,
    optional(choice(
      seq(field('address', choice($.ipv6_prefix, $.ipv6_address)), optional($._options)),
      seq(field('mode', $._non_ipv6_arg), optional($._options))
    )),
    $._newline
  ),

  nat_direction: $ => choice($._kw_inside, $._kw_outside),

  icmp_feature: $ => choice($._kw_redirects, $._kw_unreachables, $._kw_proxy_arp),

  trunk_vlan_action: $ => choice($._kw_add, $._kw_remove, $._kw_except),

  ip_access_group_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('family', alias(seq(choice($._kw_ip, $._kw_ipv4, $._kw_ipv6)), $.address_family)),
    $._kw_access_group,
    field('acl', $._argument),
    optional(seq(field('direction', $._any_word), optional($._options))),
    $._newline
  ),

  ipv6_traffic_filter_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ipv6,
    $._kw_traffic_filter,
    field('acl', $._argument),
    optional(field('direction', $._any_word)),
    $._newline
  ),

  // Both interface (`ip nat inside|outside|enable`) and global (`ip nat inside source static|list ...`, `ip nat pool ...`)
  ip_nat_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_nat,
    choice(
      seq(
        field('direction', $.nat_direction),
        optional(choice(
          seq(
            $._kw_source,
            choice(
              seq(
                field('type', alias(seq($._kw_static), $.nat_type)),
                choice(
                  seq(field('protocol', alias(seq(choice($._kw_tcp, $._kw_udp)), $.acl_protocol)), field('local_ip', $.ipv4_address), optional($._options)),
                  seq(field('local_ip', $.ipv4_address), optional($._options)),
                  seq(field('option', $._non_ipv4_arg), optional($._options))
                )
              ),
              seq($._kw_list, field('acl', choice($.number, $.word)), optional($._options)),
              seq(field('option', $._argument), optional($._options))
            )
          ),
          seq(field('option', $._argument), optional($._options))
        ))
      ),
      seq($._kw_pool, field('pool', $.word), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    ),
    $._newline
  ),

  // `no ip redirects`, `no ip unreachables`, `no ip proxy-arp`, `no ipv6 redirects|unreachables`
  ip_icmp_feature_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('family', alias(seq(choice($._kw_ip, $._kw_ipv6)), $.address_family)),
    field('feature', $.icmp_feature),
    optional($._options),
    $._newline
  ),

  // uRPF: `ip|ipv6 verify unicast source reachable-via rx ...`
  ip_verify_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('family', alias(seq(choice($._kw_ip, $._kw_ipv6)), $.address_family)),
    $._kw_verify,
    optional($._options),
    $._newline
  ),

  // L2 switch security: `ip dhcp snooping trust|limit ...`, `ip arp inspection trust|limit ...`
  ip_l2_security_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    choice(
      seq(field('feature', alias(seq($._kw_dhcp), $.l2_security_feature)), $._kw_snooping, optional($._options)),
      seq(field('feature', alias(seq($._kw_arp), $.l2_security_feature)), $._kw_inspection, optional($._options))
    ),
    $._newline
  ),

  // Both global (`no cdp run`) and interface (`no cdp enable`)
  cdp_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_cdp,
    optional($._options),
    $._newline
  ),

  // `storm-control broadcast|multicast|unicast level ...`
  storm_control_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_storm_control,
    field('traffic', $._any_word),
    optional($._options),
    $._newline
  ),

  // NetFlow on interface: `ip|ipv6 flow ingress|egress|monitor ...`
  ip_flow_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('family', alias(seq(choice($._kw_ip, $._kw_ipv6)), $.address_family)),
    $._kw_flow,
    optional($._options),
    $._newline
  ),

  // `ip|ipv6 virtual-reassembly [in|out|...]`
  ip_virtual_reassembly_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('family', alias(seq(choice($._kw_ip, $._kw_ipv6)), $.address_family)),
    $._kw_virtual_reassembly,
    optional($._options),
    $._newline
  ),

  // `ip nbar protocol-discovery ...`
  ip_nbar_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_nbar,
    optional($._options),
    $._newline
  ),

  // `ipv6 enable`
  ipv6_enable_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ipv6,
    $._kw_enable,
    $._newline
  ),

  // `ipv6 dhcp client pd ...` / `ipv6 dhcp server ...`
  ipv6_dhcp_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ipv6,
    $._kw_dhcp,
    optional($._options),
    $._newline
  ),

  // `hold-queue <size> in|out`
  hold_queue_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_hold_queue,
    field('size', $.number),
    field('direction', $._any_word),
    $._newline
  ),

  // `ppp authentication|chap|pap|ipcp|...`
  ppp_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ppp,
    field('feature', $._any_word),
    optional($._options),
    $._newline
  ),

  // `dialer pool|idle-timeout|...` and `dialer-group <n>`
  dialer_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    choice($._kw_dialer, $._kw_dialer_group),
    optional($._options),
    $._newline
  ),

  // `ip helper-address [vrf <VRF>] <IP> [opts...]`
  ip_helper_address_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_helper_address,
    choice(
      seq($._kw_vrf, field('vrf', $.word), field('address', choice($.ipv4_address, $.word)), optional($._options)),
      seq(field('address', choice($.ipv4_address, $.word)), optional($._options))
    ),
    $._newline
  ),

  // `ip ospf <pid> area <area>` or `ip ospf network|cost|priority ...`
  ip_ospf_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_ospf,
    choice(
      seq(
        field('process', $.number),
        $._kw_area,
        field('area', choice($.number, $.ipv4_address)),
        optional($._options)
      ),
      seq(field('option', $._arg_no_number), optional($._options))
    ),
    $._newline
  ),

  // `service-policy input|output <policy>` and ZBFW `service-policy type inspect <policy>`
  service_policy_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_service_policy,
    choice(
      seq($._kw_type, field('type', $.word), field('policy', $.word), optional($._options)),
      seq(field('direction', $.word), field('policy', $.word), optional($._options))
    ),
    $._newline
  ),

  // Covers IOS `ip vrf forwarding <VRF>`, IOS-XE `vrf forwarding <VRF>`, NX-OS `vrf member <VRF>`, and IOS-XR `vrf <VRF>`
  vrf_forwarding_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    choice(
      seq(
        $._kw_ip,
        $._kw_vrf,
        $._kw_forwarding,
        optional(field('vrf', $.word))
      ),
      seq(
        $._kw_vrf,
        choice(
          seq($._kw_forwarding, optional(field('vrf', $.word))),
          seq($._kw_member, optional(field('vrf', $.word))),
          field('vrf', $.word)
        )
      )
    ),
    $._newline
  ),

  lldp_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_lldp,
    optional($._options),
    $._newline,
    optional(field('body', $.block))
  ),

  bundle_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_bundle,
    optional($._options),
    $._newline
  ),

  lacp_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_lacp,
    optional($._options),
    $._newline
  ),

  bfd_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_bfd,
    optional($._options),
    $._newline,
    optional(field('body', $.block))
  ),

  rewrite_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_rewrite,
    optional($._options),
    $._newline
  ),

  iface_flow_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_flow,
    optional($._options),
    $._newline
  ),

  // NX-OS `ip router ospf UNDERLAY area 0.0.0.0` & IOS `ip router isis CORE`
  ip_router_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_router,
    field('protocol', $._any_word),
    optional($._options),
    $._newline
  ),

  ip_forward_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_forward,
    optional($._options),
    $._newline
  ),

  hsrp_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_hsrp,
    optional(choice(
      seq(field('group', $.number), optional($._options)),
      seq(field('option', $._arg_no_number), optional($._options))
    )),
    $._newline,
    optional(field('body', $.ha_overlay_body))
  ),

  // Shared body for HSRP, vPC domain, and VXLAN member-vni blocks
  ha_overlay_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.hsrp_ip_statement,
      $.hsrp_priority_statement,
      $.hsrp_auth_statement,
      $.mcast_group_statement,
      $.ingress_replication_statement,
      $.vpc_peer_keepalive_statement,
      $.vpc_role_statement,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  hsrp_ip_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    field('vip', choice($.ipv4_address, $.ipv6_address, $._any_word)),
    optional($._options),
    $._newline
  ),

  hsrp_priority_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_priority,
    field('priority', $.number),
    optional($._options),
    $._newline
  ),

  hsrp_auth_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_authentication,
    optional($._options),
    $._newline
  ),

  vrrp_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_vrrp,
    field('group', $.number),
    optional(choice(
      seq($._kw_ip, field('vip', choice($.ipv4_address, $.ipv6_address, $.word)), optional($._options)),
      seq($._kw_priority, field('priority', $.number), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline
  ),

  member_vni_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_member,
    optional(choice(
      seq($._kw_vni, field('vni', choice($.number, $.word)), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline,
    optional(field('body', $.ha_overlay_body))
  ),

  mcast_group_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_mcast_group,
    field('group', choice($.ipv4_address, $.ipv6_address, $._any_word)),
    optional($._options),
    $._newline
  ),

  ingress_replication_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ingress_replication,
    optional($._options),
    $._newline
  ),

  host_reachability_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_host_reachability,
    optional($._options),
    $._newline
  ),

  member_interface_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_member_interface,
    field('interface', choice($.interface_name, $._any_word)),
    $._newline
  ),

  iface_vlan_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_vlan,
    field('vlan', $.number),
    $._newline
  ),

  asa_ospf_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ospf,
    optional($._options),
    $._newline
  ),

  udld_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_udld,
    optional($._options),
    $._newline
  ),

  source_interface_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_source_interface,
    optional(field('interface', choice($.interface_name, $._any_word))),
    $._newline
  ),

  load_interval_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_load_interval,
    optional($._options),
    $._newline
  ),

  autostate_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_autostate,
    $._newline
  ),

  negotiate_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_negotiate,
    optional($._options),
    $._newline
  ),

  ip_mtu_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_mtu,
    optional(field('size', $.number)),
    $._newline
  ),

  tunnel_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_tunnel,
    optional(choice(
      seq($._kw_source, field('source', choice($.interface_name, $.ipv4_address, $.ipv6_address, $.word)), optional($._options)),
      seq($._kw_destination, field('destination', choice($.ipv4_address, $.ipv6_address, $.word)), optional($._options)),
      seq($._kw_mode, field('mode', $.word), optional($._options)),
      seq($._kw_vrf, field('vrf', $.word), optional($._options)),
      seq($._kw_protection, field('protection', $.word), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline
  ),

  zone_member_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_zone_member,
    field('type', $.word),
    field('zone', $.word),
    $._newline
  ),

  access_session_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_access_session,
    $._opt_tail
  ),

  dot1x_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_dot1x,
    $._opt_tail
  ),

  iface_crypto_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_crypto,
    optional(choice(
      seq($._kw_map, field('map', $.word), optional($._options)),
      seq($._kw_ipsec, optional($._options)),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline
  ),

  shutdown_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_shutdown,
    $._opt_tail
  ),

  switchport_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_switchport,
    optional(choice(
      seq($._kw_mode, field('mode', $.word), optional($._options)),
      seq(field('feature', alias(seq($._kw_port_security), $.switchport_feature)), optional($._options)),
      seq(
        $._kw_access,
        choice(
          seq($._kw_vlan, optional(seq(field('vlan', choice($.number, $.word)), optional($._options)))),
          seq(field('option', $._argument), optional($._options))
        )
      ),
      seq(
        $._kw_voice,
        choice(
          seq($._kw_vlan, optional(seq(field('vlan', choice($.number, $.word)), optional($._options)))),
          seq(field('option', $._argument), optional($._options))
        )
      ),
      seq(
        $._kw_trunk,
        choice(
          seq(
            $._kw_allowed,
            $._kw_vlan,
            choice(
              seq(field('action', $.trunk_vlan_action), field('vlans', $.vlan_list), optional($._options)),
              seq(field('action', alias(seq(choice($._kw_all, $._kw_none)), $.trunk_vlan_action)), optional($._options)),
              seq(field('vlans', $.vlan_list), optional($._options))
            )
          ),
          seq($._kw_native, $._kw_vlan, optional(seq(field('vlan', choice($.number, $.word)), optional($._options)))),
          seq(field('option', $._argument), optional($._options))
        )
      ),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline
  ),

  encapsulation_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_encapsulation,
    field('type', $._any_word),
    optional(choice(
      seq(field('vlan', $.number), optional($._options)),
      seq(field('option', $._arg_no_number), optional($._options))
    )),
    $._newline
  ),

  channel_group_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_channel_group,
    field('group', $.number),
    optional($._options),
    $._newline
  ),

  // `dialer-list <group> protocol ip|ipv6 permit|list ...`
  dialer_list_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_dialer_list,
    field('group', $.number),
    optional($._options),
    $._newline
  ),

  standby_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_standby,
    optional(choice(
      seq(
        field('group', $.number),
        optional(choice(
          seq($._kw_ip, field('vip', choice($.ipv4_address, $.ipv6_address, $.word)), optional($._options)),
          seq($._kw_priority, field('priority', $.number), optional($._options)),
          seq(field('option', $._argument), optional($._options))
        ))
      ),
      seq(field('option', $._arg_no_number), optional($._options))
    )),
    $._newline
  ),

  mtu_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_mtu,
    optional(field('size', $.number)),
    $._newline
  ),

  bandwidth_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_bandwidth,
    optional(choice(
      seq(field('kbps', $.number), optional($._options)),
      seq(field('option', $._arg_no_number), optional($._options))
    )),
    $._newline
  ),

  speed_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_speed,
    optional(field('speed', choice($.number, $._any_word))),
    $._newline
  ),

  duplex_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_duplex,
    optional(field('mode', $._any_word)),
    $._newline
  ),
};
