/**
 * @file Switching & QoS configuration semantic rules
 *       (vlan, class-map, policy-map).
 */

const { kw, wordExcluding } = require('./primitives');

kw('vlan');
kw('name');
kw('class-map');
kw('policy-map');
kw('class');

module.exports = {
  vlan_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_vlan,
    field('id', choice($.number, $._any_word)),
    optional($._options),
    $._newline,
    optional(field('body', $.vlan_body))
  ),

  vlan_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.vlan_name_statement,
      $.description_statement,
      alias($._vlan_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  _head_vlan: $ => wordExcluding($, ['no', 'default', 'description', 'name']),

  _vlan_command: $ => seq(
    optional(field('modifier', $.modifier)),
    field('name', $._head_vlan),
    optional($._arguments),
    $._newline,
    optional(field('body', $.block))
  ),

  vlan_name_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_name,
    field('name', $._any_word),
    $._newline
  ),

  class_map_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_class_map,
    $._arguments,
    $._newline,
    optional(field('body', $.block))
  ),

  policy_map_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_policy_map,
    field('name', $._any_word),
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
      alias($._policy_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  _head_policy: $ => wordExcluding($, ['no', 'default', 'description', 'class']),

  _policy_command: $ => seq(
    optional(field('modifier', $.modifier)),
    field('name', $._head_policy),
    optional($._arguments),
    $._newline,
    optional(field('body', $.block))
  ),

  policy_class_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_class,
    field('name', $._any_word),
    $._newline,
    optional(field('body', $.block))
  ),
};
