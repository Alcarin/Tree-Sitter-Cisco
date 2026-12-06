/**
 * @file Security configuration semantic rules
 *       (named IPv4/IPv6 access-lists, numbered access-lists, ACL entries & remarks,
 *        object-groups for IOS/ASA/NX-OS).
 */

const { kw, wordExcluding, argExcluding } = require('./primitives');

kw('access-list');
kw('standard');
kw('extended');
kw('permit', 'perm');
kw('deny');
kw('remark');
kw('sequence');
kw('object-group');

const ACL_OWN_HEADS = ['no', 'default', 'remark', 'permit', 'deny', 'sequence'];

module.exports = {
  // Named IPv4 ACL (`ip access-list standard|extended <NAME>`) and IPv6 ACL (`ipv6 access-list <NAME>`)
  access_list_block: $ => seq(
    optional(field('modifier', $.modifier)),
    choice(
      seq(
        field('family', $._kw_ip),
        $._kw_access_list,
        field('type', choice($._kw_standard, $._kw_extended)),
        field('name', choice($.number, $._any_word))
      ),
      seq(
        field('family', $._kw_ipv6),
        $._kw_access_list,
        field('name', choice($.number, $._any_word))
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
      alias($._acl_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  _head_acl: $ => wordExcluding($, ACL_OWN_HEADS),
  _arg_numbered_acl_other: $ => argExcluding($, ['remark', 'standard', 'extended', 'permit', 'deny']),

  _acl_command: $ => seq(
    optional(field('modifier', $.modifier)),
    field('name', $._head_acl),
    optional($._arguments),
    $._newline,
    optional(field('body', $.block))
  ),

  // Numbered / ASA global ACL line: `access-list <ID> remark|permit|deny ...`
  numbered_acl_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_access_list,
    field('name', choice($.number, $._any_word)),
    choice(
      seq($._kw_remark, optional(field('text', $.free_text))),
      seq(
        field('type', choice($._kw_standard, $._kw_extended)),
        field('action', choice($._kw_permit, $._kw_deny)),
        optional($._arguments)
      ),
      seq(
        field('action', choice($._kw_permit, $._kw_deny)),
        optional($._arguments)
      ),
      seq(
        field('argument', $._arg_numbered_acl_other),
        optional($._arguments)
      )
    ),
    $._newline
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

  acl_entry: $ => seq(
    optional(choice(
      field('sequence', $.number),
      seq($._kw_sequence, field('sequence', $.number))
    )),
    field('action', choice($._kw_permit, $._kw_deny)),
    optional($._arguments),
    $._newline
  ),

  // `object-group network|service|protocol|icmp-type <NAME> [proto]`
  object_group_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_object_group,
    field('type', $._any_word),
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.block))
  ),
};
