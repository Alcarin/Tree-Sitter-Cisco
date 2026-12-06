/**
 * @file Routing configuration semantic rules
 *       (router BGP/OSPF/EIGRP/ISIS/RIP, address-family, neighbor, network,
 *        redistribute, static routes, route-map).
 */

const { kw, wordExcluding, argExcluding } = require('./primitives');

kw('router');
kw('route');
kw('route-map');
kw('address-family');
kw('neighbor');
kw('network');
kw('redistribute');
kw('remote-as');
kw('area');
kw('mask');
kw('match');
kw('set');

const ROUTER_OWN_HEADS = [
  'no', 'default', 'description', 'address-family',
  'neighbor', 'network', 'redistribute',
];

const ROUTE_MAP_OWN_HEADS = ['no', 'default', 'description', 'match', 'set'];

module.exports = {
  // Unified router block for BGP, OSPF, EIGRP, IS-IS, RIP across IOS/XE/XR/NX-OS
  router_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_router,
    field('protocol', $._any_word),
    optional(seq(
      field('instance', choice($.number, $._any_word)),
      optional($._options)
    )),
    $._newline,
    optional(field('body', $.router_body))
  ),

  router_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.address_family_block,
      $.neighbor_statement,
      $.network_statement,
      $.redistribute_statement,
      $.description_statement,
      alias($._router_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  _head_router: $ => wordExcluding($, ROUTER_OWN_HEADS),
  _arg_no_remote_as: $ => argExcluding($, ['remote-as']),
  _arg_no_area: $ => argExcluding($, ['area']),
  _arg_no_mask_or_ipv4: $ => choice(
    $.ipv4_prefix, $.ipv6_prefix, $.ipv6_address,
    $.mac_address, $.interface_name, $.quoted_string, $.number,
    wordExcluding($, ['mask'])
  ),
  _word_no_vrf: $ => wordExcluding($, ['vrf']),

  _router_command: $ => seq(
    optional(field('modifier', $.modifier)),
    field('name', $._head_router),
    optional($._arguments),
    $._newline,
    optional(field('body', $.block))
  ),

  address_family_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_address_family,
    field('family', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  neighbor_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_neighbor,
    field('peer', choice($.ipv4_address, $.ipv6_address, $._any_word)),
    optional(choice(
      seq($._kw_remote_as, field('remote_as', choice($.number, $._any_word)), optional($._options)),
      seq(field('option', $._arg_no_remote_as), optional($._options))
    )),
    $._newline,
    optional(field('body', $.block))
  ),

  network_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_network,
    field('prefix', choice($.ipv4_prefix, $.ipv4_address, $.ipv6_prefix, $.ipv6_address, $._any_word)),
    optional(choice(
      seq($._kw_mask, field('mask', $.ipv4_address), optional($._options)),
      seq(
        field('wildcard', $.ipv4_address),
        optional(choice(
          seq($._kw_area, field('area', choice($.number, $.ipv4_address)), optional($._options)),
          seq(field('option', $._arg_no_area), optional($._options))
        ))
      ),
      seq(field('option', $._arg_no_mask_or_ipv4), optional($._options))
    )),
    $._newline
  ),

  redistribute_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_redistribute,
    field('protocol', $._any_word),
    optional($._options),
    $._newline
  ),

  // Static routes: `ip route [vrf NAME] <dest> ...` and `ipv6 route [vrf NAME] <prefix> ...`
  static_route_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('family', choice($._kw_ip, $._kw_ipv6)),
    $._kw_route,
    choice(
      seq(
        $._kw_vrf,
        field('vrf', $._any_word),
        field('destination', choice($.ipv4_prefix, $.ipv4_address, $.ipv6_prefix, $.ipv6_address, $._any_word))
      ),
      field('destination', choice($.ipv4_prefix, $.ipv4_address, $.ipv6_prefix, $.ipv6_address, $._word_no_vrf))
    ),
    optional($._options),
    $._newline
  ),

  // `route-map <NAME> [permit|deny] [seq]`
  route_map_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_route_map,
    field('name', $._any_word),
    optional(field('action', choice($._kw_permit, $._kw_deny))),
    optional(field('sequence', $.number)),
    $._newline,
    optional(field('body', $.route_map_body))
  ),

  route_map_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.match_statement,
      $.set_statement,
      alias($._route_map_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  _head_route_map: $ => wordExcluding($, ROUTE_MAP_OWN_HEADS),

  _route_map_command: $ => seq(
    optional(field('modifier', $.modifier)),
    field('name', $._head_route_map),
    optional($._arguments),
    $._newline,
    optional(field('body', $.block))
  ),

  match_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_match,
    optional($._arguments),
    $._newline
  ),

  set_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_set,
    optional($._arguments),
    $._newline
  ),
};
