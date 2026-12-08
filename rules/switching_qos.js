/**
 * @file Switching & QoS configuration semantic rules
 *       (vlan, class-map, policy-map).
 */

const { kw } = require('./primitives');

kw('vlan');
kw('vpc');
kw('name');
kw('vn-segment');
kw('state');
kw('spanning-tree');
kw('flow');
kw('class-map');
kw('end-class-map');
kw('policy-map');
kw('end-policy-map');
kw('class');
kw('peer-keepalive');
kw('inspect');
kw('record');
kw('exporter');

module.exports = {
  _alpha_word: () => token(/[a-zA-Z][^\s]*/),

  vlan_range: $ => seq(
    field('start', $.number),
    token.immediate(prec(1, '-')),
    field('end', $.number)
  ),

  _vlan_list_item: $ => choice(
    $.vlan_range,
    $.number
  ),

  // Structured VLAN list supporting single IDs, comma lists, and ranges (e.g. `10,20,30-40`)
  vlan_list: $ => seq(
    $._vlan_list_item,
    repeat(seq(
      token.immediate(prec(1, ',')),
      $._vlan_list_item
    ))
  ),

  vlan_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_vlan,
    field('id', choice($.vlan_list, alias($._alpha_word, $.word))),
    optional($._options),
    $._newline,
    optional(field('body', $.vlan_body))
  ),

  vlan_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.vlan_name_statement,
      $.vn_segment_statement,
      $.vlan_state_statement,
      $.vlan_mode_statement,
      $.service_policy_statement,
      $.shutdown_statement,
      $.description_statement,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  vlan_name_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_name,
    field('name', $._any_word),
    $._newline
  ),

  vn_segment_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_vn_segment,
    field('vni', choice($.number, $._any_word)),
    $._newline
  ),

  vlan_state_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_state,
    field('state', $._any_word),
    $._newline
  ),

  vlan_mode_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_mode,
    field('mode', $._any_word),
    optional($._options),
    $._newline
  ),

  // NX-OS: `vpc domain <ID>` with indented body
  vpc_domain_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_vpc,
    $._kw_domain,
    field('id', choice($.number, $._any_word)),
    $._newline,
    optional(field('body', $.ha_overlay_body))
  ),

  vpc_peer_keepalive_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_peer_keepalive,
    optional(choice(
      seq($._kw_destination, field('destination', choice($.ipv4_address, $.ipv6_address, $.word)), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline
  ),

  vpc_role_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_role,
    optional(choice(
      seq($._kw_priority, field('priority', $.number), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline
  ),

  // Both global (`spanning-tree mode rapid-pvst`, `spanning-tree vlan 10,20-30 root primary`)
  // and interface (`spanning-tree portfast`, `spanning-tree bpduguard enable`)
  spanning_tree_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_spanning_tree,
    optional(choice(
      seq($._kw_mode, field('mode', $.word), optional($._options)),
      seq($._kw_vlan, field('vlans', $.vlan_list), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline
  ),

  // NetFlow / Flexible NetFlow: `flow record|monitor|exporter <NAME>`
  flow_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_flow,
    field('kind', $._any_word),
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.mgmt_body))
  ),

  flow_destination_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_destination,
    field('destination', choice($.ipv4_address, $.ipv6_address, $._any_word)),
    optional($._options),
    $._newline
  ),

  flow_transport_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_transport,
    field('protocol', $._any_word),
    optional(seq(field('port', $.number), optional($._options))),
    $._newline
  ),

  flow_source_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_source,
    field('interface', choice($.interface_name, $._any_word)),
    optional($._options),
    $._newline
  ),

  flow_record_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_record,
    field('name', $._any_word),
    optional($._options),
    $._newline
  ),

  flow_exporter_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_exporter,
    field('name', $._any_word),
    optional($._options),
    $._newline
  ),

  class_map_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_class_map,
    $._arguments,
    $._newline,
    optional(field('body', $.class_map_body))
  ),

  class_map_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.match_statement,
      $._kw_end_class_map,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  policy_map_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_policy_map,
    field('name', $.word),
    optional($._options),
    $._newline,
    optional(field('body', $.policy_map_body))
  ),

  policy_map_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.policy_class_block,
      $._kw_end_policy_map,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  policy_class_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_class,
    field('name', $.word),
    optional($._options),
    $._newline,
    optional(field('body', $.policy_class_body))
  ),

  policy_class_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.zbfw_action_statement,
      $.set_statement,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  zbfw_action: $ => choice($._kw_inspect, $._kw_drop, $._kw_pass),

  zbfw_action_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('action', $.zbfw_action),
    optional($._options),
    $._newline
  ),
};
