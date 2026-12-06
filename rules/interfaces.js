/**
 * @file Interface configuration semantic rules
 *       (interface block, IPv4/IPv6 addressing, shutdown, switchport,
 *        VRF forwarding, access-group, HSRP/standby, channel-group, L1/L2 params).
 */

const { kw, wordExcluding, argExcluding } = require('./primitives');

kw('interface', 'int');
kw('address', 'addr');
kw('shutdown', 'shut');
kw('switchport', 'sw');
kw('access-group');
kw('channel-group');
kw('standby');
kw('mtu');
kw('bandwidth');
kw('speed');
kw('duplex');
kw('forwarding');

const INTERFACE_OWN_HEADS = [
  'no', 'default', 'description', 'ip', 'ipv6', 'vrf',
  'shutdown', 'switchport', 'channel-group', 'standby',
  'mtu', 'bandwidth', 'speed', 'duplex',
];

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
      $.ip_address_statement,
      $.ipv6_address_statement,
      $.ip_access_group_statement,
      $.vrf_forwarding_statement,
      $.shutdown_statement,
      $.switchport_statement,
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

  _head_interface: $ => wordExcluding($, INTERFACE_OWN_HEADS),
  _arg_iface_ip: $ => argExcluding($, ['address', 'access-group', 'vrf']),
  _arg_no_forwarding: $ => argExcluding($, ['forwarding']),
  _arg_no_address: $ => argExcluding($, ['address']),
  _arg_no_number: $ => argExcluding($, [], true),

  // Conflict-free fallback inside interface_body (handles `ip nat`, `no ip redirects`, `pvc`, etc.)
  _interface_command: $ => choice(
    seq(
      optional(field('modifier', $.modifier)),
      field('name', $._head_interface),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    ),
    seq(
      optional(field('modifier', $.modifier)),
      field('name', alias($._kw_ip, $.word)),
      choice(
        seq(field('argument', $._arg_iface_ip), optional($._arguments)),
        seq(
          field('argument', alias($._kw_vrf, $.word)),
          optional(seq(field('argument', $._arg_no_forwarding), optional($._arguments)))
        )
      ),
      $._newline,
      optional(field('body', $.block))
    ),
    seq(
      optional(field('modifier', $.modifier)),
      field('name', alias($._kw_ipv6, $.word)),
      field('argument', $._arg_no_address),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    ),
    seq(
      optional(field('modifier', $.modifier)),
      field('name', alias($._kw_vrf, $.word)),
      field('argument', $._arg_no_forwarding),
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

  ip_access_group_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_access_group,
    field('acl', $._argument),
    optional(field('direction', $._any_word)),
    $._newline
  ),

  // Covers both legacy `ip vrf forwarding <VRF>` and modern `vrf forwarding <VRF>`
  vrf_forwarding_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    optional($._kw_ip),
    $._kw_vrf,
    $._kw_forwarding,
    field('vrf', $._any_word),
    $._newline
  ),

  shutdown_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_shutdown,
    $._newline
  ),

  switchport_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_switchport,
    optional($._options),
    $._newline
  ),

  channel_group_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_channel_group,
    field('group', $.number),
    optional($._options),
    $._newline
  ),

  standby_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_standby,
    optional(choice(
      seq(field('group', $.number), optional($._options)),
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
    optional(field('kbps', $.number)),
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
