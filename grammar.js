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
  wordExcluding,
  argExcluding,
  buildKeywordRules,
} = require('./rules/primitives');
const system = require('./rules/system');
const interfaces = require('./rules/interfaces');
const routing = require('./rules/routing');
const security = require('./rules/security');
const switchingQos = require('./rules/switching_qos');

// Build hidden keyword rules AFTER all semantic modules have registered their keywords
const keywordRules = buildKeywordRules();

const TOP_LEVEL_OWN_HEADS = [
  'no', 'default', 'version', 'hostname', 'banner', 'username',
  'vrf', 'line', 'interface', 'router', 'route-map', 'access-list',
  'object-group', 'vlan', 'class-map', 'policy-map', 'ip', 'ipv6',
];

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
      $.hostname_statement,
      $.banner_block,
      $.username_statement,
      $.vrf_block,
      $.line_block,
      $.interface_block,
      $.router_block,
      $.static_route_statement,
      $.route_map_block,
      $.access_list_block,
      $.numbered_acl_statement,
      $.object_group_block,
      $.vlan_block,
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

    _head_block: $ => wordExcluding($, ['no', 'default', 'description']),
    _head_top: $ => wordExcluding($, TOP_LEVEL_OWN_HEADS),
    _arg_top_ip: $ => argExcluding($, ['route', 'access-list']),
    _arg_top_acl_other: $ => argExcluding($, ['standard', 'extended']),

    _block_command: $ => seq(
      optional(field('modifier', $.modifier)),
      field('name', $._head_block),
      optional($._arguments),
      $._newline,
      optional(field('body', $.block))
    ),

    // Cisco comment line starting with `!`
    comment: $ => seq(
      token(seq('!', /[^\r\n]*/)),
      $._newline
    ),

    // Top-level structural fallback (handles any unmapped Cisco command or block,
    // including generic `ip ...` / `ipv6 ...` like `ip cef`, `ip nat`, `ipv6 dhcp pool`)
    command_statement: $ => choice(
      seq(
        optional(field('modifier', $.modifier)),
        field('name', $._head_top),
        optional($._arguments),
        $._newline,
        optional(field('body', $.block))
      ),
      seq(
        optional(field('modifier', $.modifier)),
        field('name', alias($._kw_ip, $.word)),
        choice(
          seq(field('argument', $._arg_top_ip), optional($._arguments)),
          seq(
            field('argument', alias($._kw_access_list, $.word)),
            field('argument', $._arg_top_acl_other),
            optional($._arguments)
          )
        ),
        $._newline,
        optional(field('body', $.block))
      ),
      seq(
        optional(field('modifier', $.modifier)),
        field('name', alias($._kw_ipv6, $.word)),
        field('argument', $._arg_top_ip),
        optional($._arguments),
        $._newline,
        optional(field('body', $.block))
      )
    ),

    // Shared argument lists (keeps LR state table compact)
    _arguments: $ => repeat1(field('argument', $._argument)),
    _options: $ => repeat1(field('option', $._argument)),

    _any_word: $ => wordExcluding($, []),

    _argument: $ => choice(
      $.ipv4_prefix,
      $.ipv4_address,
      $.ipv6_prefix,
      $.ipv6_address,
      $.mac_address,
      $.interface_name,
      $.quoted_string,
      $.number,
      $._any_word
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
