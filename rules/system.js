/**
 * @file System & Global Configuration semantic rules
 *       (version, hostname, banner, username, vrf, line, description).
 */

const { kw, wordExcluding } = require('./primitives');

kw('version');
kw('hostname', 'host');
kw('banner');
kw('username', 'user');
kw('vrf');
kw('definition');
kw('line');
kw('description', 'desc');
kw('exec-timeout');
kw('transport');

module.exports = {
  version_statement: $ => seq(
    $._kw_version,
    field('version', $._argument),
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
    $.banner_delimiter,
    optional(field('body', $.banner_body)),
    $.banner_delimiter,
    $._newline
  ),

  description_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_description,
    optional(field('text', $.free_text)),
    $._newline
  ),

  username_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_username,
    field('name', $._any_word),
    optional($._options),
    $._newline
  ),

  _word_no_definition: $ => wordExcluding($, ['definition']),

  // `vrf definition <NAME>` (IOS-XE / IOS) & `vrf context <NAME>` (NX-OS)
  vrf_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_vrf,
    choice(
      seq(
        field('kind', $._kw_definition),
        field('name', $._any_word)
      ),
      seq(
        field('kind', $._word_no_definition),
        optional($._arguments)
      )
    ),
    $._newline,
    optional(field('body', $.block))
  ),

  // `line con 0`, `line vty 0 4`, `line aux 0`, `line 2`
  line_block: $ => seq(
    $._kw_line,
    choice(
      seq(
        field('type', $._any_word),
        field('start', $.number),
        optional(field('end', $.number))
      ),
      seq(
        field('start', $.number),
        optional(field('end', $.number))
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
      $.line_transport_statement,
      $.description_statement,
      alias($._line_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  _head_line: $ => wordExcluding($, ['no', 'default', 'description', 'exec-timeout', 'transport']),

  _line_command: $ => seq(
    optional(field('modifier', $.modifier)),
    field('name', $._head_line),
    optional($._arguments),
    $._newline,
    optional(field('body', $.block))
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

  line_transport_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_transport,
    field('direction', $._any_word),
    repeat(field('protocol', $._any_word)),
    $._newline
  ),
};
