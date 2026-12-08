/**
 * @file Lexical primitives and keyword helpers for Cisco configurations
 *       (IOS, IOS-XE, IOS-XR, NX-OS, ASA).
 *
 * Design principles:
 *  - Single source of truth for all value tokens.
 *  - Zero internal whitespace in atomic tokens (never steals `vlan 10`).
 *  - Interface names require a numeric suffix (never steals `lo`, `se`, `po`).
 *  - One `ipv4_address` token for IPs, subnet masks, and wildcard masks;
 *    semantic role is expressed via rule `field(...)` names.
 *  - Keywords are defined as hidden `_kw_*` rules aliased to canonical anonymous
 *    literals (idiomatic Tree-sitter ASTs + clean `highlights.scm`), while also
 *    remaining usable as generic arguments via `wordExcluding(...)`.
 */

const IPV4_PART = /(25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])/;
const IPV4_SEQ = seq(IPV4_PART, '.', IPV4_PART, '.', IPV4_PART, '.', IPV4_PART);

const HEX4 = /[0-9a-fA-F]{1,4}/;

const IPV6_CORE = choice(
  // Full 8 groups
  seq(HEX4, ':', HEX4, ':', HEX4, ':', HEX4, ':', HEX4, ':', HEX4, ':', HEX4, ':', HEX4),
  // IPv4-embedded IPv6 (e.g. ::FFFF:0.0.0.0, ::127.0.0.0, ::ffff:192.0.2.1)
  seq('::', optional(seq(HEX4, ':')), IPV4_SEQ),
  seq(HEX4, '::', optional(seq(HEX4, ':')), IPV4_SEQ),
  // Compressed forms with ::
  seq(repeat1(seq(HEX4, ':')), ':'),
  seq(HEX4, ':', repeat1(seq(':', HEX4))),
  seq(HEX4, ':', HEX4, ':', repeat1(seq(':', HEX4))),
  seq(HEX4, ':', HEX4, ':', HEX4, ':', repeat1(seq(':', HEX4))),
  seq(HEX4, ':', HEX4, ':', HEX4, ':', HEX4, ':', repeat1(seq(':', HEX4))),
  seq(HEX4, ':', HEX4, ':', HEX4, ':', HEX4, ':', HEX4, ':', repeat1(seq(':', HEX4))),
  seq(':', repeat1(seq(':', HEX4))),
  '::'
);

/**
 * Case-insensitive regex for a literal keyword.
 */
function ci(word) {
  return new RegExp(
    word
      .split('')
      .map((ch) =>
        /[a-zA-Z]/.test(ch)
          ? `[${ch.toLowerCase()}${ch.toUpperCase()}]`
          : ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      )
      .join('')
  );
}

/**
 * Central keyword registry.
 * Each keyword registers a hidden `_kw_<name>` rule aliased to its canonical literal.
 */
const keywordDefs = new Map();

function kw(canonical, ...aliases) {
  const ruleName = `_kw_${canonical.replace(/[^a-zA-Z0-9]/g, '_')}`;
  if (!keywordDefs.has(ruleName)) {
    const patterns = [ci(canonical), ...aliases.map((a) => ci(a))];
    keywordDefs.set(ruleName, {
      canonical,
      rule: () => alias(token(patterns.length === 1 ? patterns[0] : choice(...patterns)), canonical),
    });
  }
  return ruleName;
}

/**
 * Returns `$.word`. Because `word: $ => $.word` is configured in `grammar.js`,
 * Tree-sitter's context-sensitive lexer (`ts_lex_keywords`) automatically matches
 * registered keywords ONLY in states where those keywords are valid lookaheads,
 * and falls back to `$.word` everywhere else — keeping LR(1) dispatch 100%
 * conflict-free without duplicating 380+ keyword alternatives into every state.
 */
function wordExcluding($, _excludedCanonicals = []) {
  return $.word;
}

/**
 * Returns a Tree-sitter choice matching any typed argument EXCEPT keywords
 * in `excludedCanonicals` (and optionally `number`).
 */
function argExcluding($, excludedCanonicals = [], excludeNumber = false) {
  const alts = [
    $.ipv4_prefix,
    $.ipv4_address,
    $.ipv6_prefix,
    $.ipv6_address,
    $.mac_address,
    $.interface_name,
    $.quoted_string,
  ];
  if (!excludeNumber) {
    alts.push($.number);
  }
  alts.push(wordExcluding($, excludedCanonicals));
  return choice(...alts);
}

function buildKeywordRules() {
  const rules = {};
  for (const [ruleName, { rule }] of keywordDefs.entries()) {
    rules[ruleName] = rule;
  }
  return rules;
}

const INTERFACE_PREFIX = choice(
  ci('HundredGigabitEthernet'), ci('HundredGigE'), ci('Hu'),
  ci('FortyGigabitEthernet'), ci('FortyGigE'), ci('Fo'),
  ci('TwentyFiveGigabitEthernet'), ci('TwentyFiveGigE'), ci('Twe'),
  ci('TenGigabitEthernet'), ci('TenGigE'), ci('Te'),
  ci('FiveGigabitEthernet'), ci('Fi'),
  ci('TwoGigabitEthernet'), ci('Tw'),
  ci('GigabitEthernet'), ci('GigE'), ci('Gi'),
  ci('FastEthernet'), ci('Fa'),
  ci('Ethernet'), ci('Eth'), ci('Et'),
  ci('ManagementEthernet'), ci('MgmtEth'), ci('Management'), ci('Mgmt'),
  ci('Embedded-Service-Engine'), ci('Service-Engine'),
  ci('Port-channel'), ci('Po'),
  ci('Bundle-Ether'), ci('BE'),
  ci('Loopback'), ci('Lo'),
  ci('Vlan'), ci('Vl'),
  ci('Tunnel'), ci('Tu'),
  ci('Serial'), ci('Se'),
  ci('Dialer'), ci('Di'),
  ci('Null'), ci('Nu'),
  ci('ATM'),
  ci('BDI'), ci('BVI'),
  ci('Multilink'), ci('Mu'),
  ci('Virtual-Template'), ci('Virtual-Access'),
  ci('Async'),
  ci('Cellular'),
  ci('nve'),
  ci('Vlanif')
);

// Shared core keywords
kw('no');
kw('default');
kw('ip');
kw('ipv6');

const primitives = {
  // ── Network Primitives ─────────────────────────────────────────────────────
  // All value primitives share lexical precedence 0 so longest-match ALWAYS wins
  // (e.g. `65000:1`, `0/38`, `10,20,30-40`, `3.uk.pool.ntp.org` stay atomic `word`
  // tokens instead of being split at a leading `number`), while exact matches
  // automatically beat the grammar's `word` token.
  ipv4_prefix: () => token(seq(IPV4_SEQ, '/', /(3[0-2]|[12]?[0-9])/)),

  ipv4_address: () => token(IPV4_SEQ),

  ipv6_prefix: () => token(seq(IPV6_CORE, '/', /(12[0-8]|1[01][0-9]|[1-9]?[0-9])/)),

  ipv6_address: () => token(seq(
    IPV6_CORE,
    optional(seq('%', /[a-zA-Z0-9._\/\-]+/))
  )),

  mac_address: () => token(choice(
    /[0-9a-fA-F]{4}\.[0-9a-fA-F]{4}\.[0-9a-fA-F]{4}/,
    /[0-9a-fA-F]{2}(:[0-9a-fA-F]{2}){5}/,
    /[0-9a-fA-F]{2}(-[0-9a-fA-F]{2}){5}/
  )),

  // Interface name: numeric slot/port identifier is mandatory (no internal whitespace).
  // Supports IOS-XR rack/slot notation such as `MgmtEth0/RP0/CPU0/0`.
  interface_name: () => token(seq(
    INTERFACE_PREFIX,
    /[0-9]+([\/:][a-zA-Z0-9]+)*(\.[0-9]+)?/
  )),

  // ── Scalar Primitives ──────────────────────────────────────────────────────
  quoted_string: () => token(choice(
    seq('"', /[^"\r\n]*/, '"'),
    seq("'", /[^'\r\n]*/, "'")
  )),

  number: () => token(/[0-9]+/),

  // Generic CLI argument/identifier token (catch-all)
  word: () => token(/[^\s!"'][^\s]*/),

  // Free text to EOL (only valid after `description` or `remark`)
  free_text: () => token(prec(-1, /[^\s\r\n][^\r\n]*/)),

  // Named modifier node (`no` / `default`) for easy AST queries
  modifier: $ => choice($._kw_no, $._kw_default),
};

module.exports = {
  primitives,
  ci,
  kw,
  wordExcluding,
  argExcluding,
  buildKeywordRules,
};
