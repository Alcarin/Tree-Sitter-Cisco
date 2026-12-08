/**
 * @file Tree-sitter grammar for Cisco configurations (IOS, IOS-XE, IOS-XR, NX-OS, ASA).
 *
 * Architecture: "Structural-First + Semantic Core"
 *  - Universal indentation-based block structure (`command_statement` + optional `block`)
 *    guarantees 0 errors and arbitrary nesting depth on any Cisco config.
 *  - Semantic core modules enrich key constructs (system, interfaces, routing, security,
 *    switching, QoS) with dedicated AST nodes and named fields with ZERO GLR conflicts.
 */

const {
  primitives,
  buildKeywordRules,
} = require('./rules/primitives');
const system = require('./rules/system');
const interfaces = require('./rules/interfaces');
const routing = require('./rules/routing');
const security = require('./rules/security');
const switchingQos = require('./rules/switching_qos');

// Build hidden keyword rules AFTER all semantic modules have registered their keywords
const keywordRules = buildKeywordRules();

module.exports = grammar({
  name: 'cisco',

  word: $ => $.word,

  extras: $ => [
    /[ \t]/,
  ],

  externals: $ => [
    $._indent,
    $._dedent,
    $._newline,
    $.banner_delimiter,
    $.banner_body,
    $._error_sentinel,
  ],

  conflicts: $ => [],

  rules: {
    config_file: $ => repeat($._top_level_item),

    _top_level_item: $ => choice(
      $.comment,
      $.version_statement,
      $.failover_statement,
      $.hostname_statement,
      $.banner_block,
      $.username_statement,
      $.enable_statement,
      $.service_statement,
      $.feature_statement,
      $.clock_statement,
      $.errdisable_statement,
      $.key_chain_block,
      $.login_statement,
      $.security_statement,
      $.role_block,
      $.telemetry_block,
      $.boot_marker_statement,
      $.boot_statement,
      $.system_statement,
      $.track_block,
      $.ip_sla_block,
      $.fabric_statement,
      $.nv_statement,
      $.evpn_block,
      $.ip_pim_statement,
      $.bfd_template_block,
      $.device_tracking_block,
      $.archive_block,
      $.redundancy_block,
      $.control_plane_block,
      $.license_statement,
      $.memory_statement,
      $.scheduler_statement,
      $.configuration_statement,
      $.vstack_statement,
      $.end_statement,
      $.ip_ssh_statement,
      $.ip_http_statement,
      $.ip_cef_statement,
      $.ip_source_route_statement,
      $.ip_icmp_statement,
      $.ip_mgmt_service_statement,
      $.ip_dhcp_pool_block,
      $.ip_name_server_statement,
      $.ip_domain_statement,
      $.ip_bootp_statement,
      $.ip_gratuitous_arps_statement,
      $.ip_dns_statement,
      $.ip_forward_protocol_statement,
      $.ipv6_unicast_routing_statement,
      $.logging_statement,
      $.ntp_statement,
      $.snmp_server_statement,
      $.vrf_block,
      $.line_block,
      $.interface_block,
      $.dialer_list_statement,
      $.cdp_statement,
      $.lldp_statement,
      $.lacp_statement,
      $.bfd_statement,
      $.domain_statement,
      $.ip_nat_statement,
      $.router_block,
      $.asa_route_statement,
      $.static_route_statement,
      $.prefix_list_statement,
      $.ip_as_path_statement,
      $.community_list_statement,
      $.ip_bgp_community_statement,
      $.route_map_block,
      $.route_policy_block,
      $.rpl_set_block,
      $.mpls_block,
      $.l2vpn_block,
      $.multicast_routing_block,
      $.access_list_block,
      $.acl_option_statement,
      $.numbered_acl_statement,
      $.access_group_statement,
      $.ssh_access_statement,
      $.nat_statement,
      $.same_security_traffic_statement,
      $.group_policy_block,
      $.tunnel_group_block,
      $.zone_block,
      $.zone_pair_block,
      $.service_policy_statement,
      $.object_group_block,
      $.object_block,
      $.parameter_map_block,
      $.aaa_statement,
      $.tacacs_server_block,
      $.tacacs_server_statement,
      $.radius_server_block,
      $.radius_server_statement,
      $.crypto_block,
      $.vlan_block,
      $.vpc_domain_block,
      $.spanning_tree_statement,
      $.flow_block,
      $.class_map_block,
      $.policy_map_block,
      $.command_statement,
      $._newline
    ),

    // Generic indented child block (arbitrary nesting depth for any Cisco section)
    block: $ => seq(
      $._indent,
      repeat1(choice(
        $.comment,
        $.description_statement,
        alias($._block_command, $.command_statement),
        $._newline
      )),
      $._dedent
    ),

    _block_command: $ => seq(
      optional(field('modifier', $.modifier)),
      field('name', $.word),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    ),

    // Cisco comment line starting with `!` (and IOS-XR `#` comments)
    comment: $ => seq(
      token(seq(choice('!', '#'), /[^\r\n]*/)),
      $._newline
    ),

    // Top-level structural fallback (handles any unmapped Cisco command or block,
    // including generic `ip ...` / `ipv6 ...` like `ip port-map`, `ip inspect`)
    command_statement: $ => choice(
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
            field('argument', alias($._kw_dhcp, $.word)),
            field('argument', $._argument),
            optional($._arguments)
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
        field('name', alias($._kw_mac, $.word)),
        field('argument', $._argument),
        optional($._arguments),
        $._newline,
        optional(field('body', $.block))
      ),
      seq(
        optional(field('modifier', $.modifier)),
        field('name', alias($._kw_ipv6, $.word)),
        choice(
          seq(field('argument', $._argument), optional($._arguments)),
          seq(
            field('argument', alias($._kw_dhcp, $.word)),
            field('argument', $._argument),
            optional($._arguments)
          )
        ),
        $._newline,
        optional(field('body', $.block))
      ),
      seq(
        optional(field('modifier', $.modifier)),
        field('name', alias($._kw_tacacs, $.word)),
        field('argument', $._argument),
        optional($._arguments),
        $._newline,
        optional(field('body', $.block))
      ),
      seq(
        optional(field('modifier', $.modifier)),
        field('name', alias($._kw_radius, $.word)),
        field('argument', $._argument),
        optional($._arguments),
        $._newline,
        optional(field('body', $.block))
      ),
      seq(
        optional(field('modifier', $.modifier)),
        field('name', alias($._kw_key, $.word)),
        field('argument', $._argument),
        optional($._arguments),
        $._newline,
        optional(field('body', $.block))
      ),
      seq(
        optional(field('modifier', $.modifier)),
        field('name', alias($._kw_vpc, $.word)),
        field('argument', $._argument),
        optional($._arguments),
        $._newline,
        optional(field('body', $.block))
      )
    ),

    // Shared argument lists & common tails (keeps LR state table compact)
    _arguments: $ => repeat1(field('argument', $._argument)),
    _options: $ => repeat1(field('option', $._argument)),
    _opt_tail: $ => seq(optional($._options), $._newline),

    _credential_tail: $ => choice(
      seq(
        field('encryption', $.number),
        optional(seq(field('value', $._argument), optional($._options)))
      ),
      seq(field('value', $._arg_no_number), optional($._options))
    ),

    _any_word: $ => $.word,

    _arg_no_number: $ => choice(
      $.ipv4_prefix,
      $.ipv4_address,
      $.ipv6_prefix,
      $.ipv6_address,
      $.mac_address,
      $.interface_name,
      $.quoted_string,
      $.word
    ),

    _argument: $ => choice(
      $.ipv4_prefix,
      $.ipv4_address,
      $.ipv6_prefix,
      $.ipv6_address,
      $.mac_address,
      $.interface_name,
      $.quoted_string,
      $.number,
      $.word
    ),

    ...keywordRules,
    ...primitives,
    ...system,
    ...interfaces,
    ...routing,
    ...security,
    ...switchingQos,
  },
});
