#!/usr/bin/env node
/**
 * @file Coverage audit script for tree-sitter-cisco.
 *
 * Parses a Cisco configuration file (default: test/fixtures/ios_full_router.cfg)
 * and reports the ratio of dedicated semantic AST nodes vs generic fallback
 * `command_statement` nodes, grouped by command family and parent scope.
 *
 * Usage:
 *   node scripts/audit-coverage.js [path/to/config.cfg]
 *   npm run audit:coverage -- path/to/config.cfg
 */

'use strict';

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const targetArg = process.argv[2] || 'test/fixtures/ios_full_router.cfg';
const cfgPath = path.resolve(targetArg);

if (!fs.existsSync(cfgPath)) {
  console.error(`Error: file not found: ${cfgPath}`);
  process.exit(1);
}

const lines = fs.readFileSync(cfgPath, 'utf8').split(/\r?\n/);

const out = process.platform === 'win32'
  ? execFileSync('cmd.exe', ['/d', '/c', 'npx', 'tree-sitter', 'parse', cfgPath], {
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    })
  : execFileSync('npx', ['tree-sitter', 'parse', cfgPath], {
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    });

const TWO_WORD_PREFIXES = new Set([
  'ip', 'ipv6', 'aaa', 'crypto', 'service', 'snmp-server', 'logging', 'ntp',
  'flow', 'line', 'archive', 'key', 'parameter-map', 'tacacs', 'radius',
  'control-plane', 'spanning-tree', 'clock', 'boot', 'license', 'voice',
  'dial-peer', 'bba-group', 'vpdn', 'vpdn-group', 'multilink', 'redundancy',
  'event', 'enable',
]);

const reNode = /^(\s*)(?:([a-zA-Z0-9_]+):\s*)?\(([a-zA-Z0-9_]+)\s+\[(\d+),\s*(\d+)\]\s*-\s*\[(\d+),\s*(\d+)\]/;

function extractHeadKey(text) {
  const stripped = text.replace(/^(no|default)\s+/i, '');
  const parts = stripped.split(/\s+/);
  const w1 = (parts[0] || '').toLowerCase();
  const w2 = (parts[1] || '').toLowerCase();
  if (TWO_WORD_PREFIXES.has(w1) && w2) {
    return `${w1} ${w2}`;
  }
  return w1 || '<empty>';
}

const stack = [];
const topNodeCounts = new Map();
const topLevelFallback = new Map();
const scopeFallback = new Map();

const CONTAINER_SCOPES = new Set([
  'config_file', 'block', 'interface_body', 'router_body', 'vrf_body',
  'route_policy_body', 'rpl_set_body', 'ntp_body', 'access_list_body', 'route_map_body',
  'line_body', 'vlan_body', 'class_map_body', 'policy_map_body', 'policy_class_body',
  'crypto_body', 'object_body', 'tacacs_server_body', 'aaa_group_body', 'dhcp_pool_body',
  'key_chain_body', 'key_body', 'mgmt_body', 'ha_overlay_body',
]);

let totalGlobalStatements = 0;
let dedicatedGlobalStatements = 0;
let fallbackGlobalStatements = 0;

for (const rawLine of out.split(/\r?\n/)) {
  const m = rawLine.match(reNode);
  if (!m) continue;
  const indent = m[1].length;
  const type = m[3];
  const startRow = parseInt(m[4], 10);
  const endRow = parseInt(m[6], 10);

  while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
    stack.pop();
  }
  const parent = stack.length > 0 ? stack[stack.length - 1] : null;
  stack.push({ indent, type, startRow, endRow });

  if (parent && parent.type === 'config_file') {
    topNodeCounts.set(type, (topNodeCounts.get(type) || 0) + 1);
  }

  if (parent && CONTAINER_SCOPES.has(parent.type) && type !== 'comment') {
    totalGlobalStatements++;
    if (type === 'command_statement') fallbackGlobalStatements++;
    else dedicatedGlobalStatements++;
  }

  if (type === 'command_statement') {
    const parentType = parent ? parent.type : 'root';
    const text = (lines[startRow] || '').trim();
    const key = extractHeadKey(text);
    if (parentType === 'config_file') {
      if (!topLevelFallback.has(key)) {
        topLevelFallback.set(key, { count: 0, blocks: 0, example: `L${startRow + 1}: ${text}` });
      }
      const entry = topLevelFallback.get(key);
      entry.count++;
      if (endRow > startRow + 1) entry.blocks++;
    } else {
      if (!scopeFallback.has(parentType)) scopeFallback.set(parentType, new Map());
      const mScope = scopeFallback.get(parentType);
      if (!mScope.has(key)) {
        mScope.set(key, { count: 0, example: `L${startRow + 1}: ${text}` });
      }
      mScope.get(key).count++;
    }
  }
}

console.log(`Coverage Audit: ${path.relative(process.cwd(), cfgPath)} (${lines.length} lines)\n`);
console.log('=== TOP-LEVEL NODE DISTRIBUTION ===');
const sortedTop = [...topNodeCounts.entries()].sort((a, b) => b[1] - a[1]);
let totalNonComment = 0;
let dedicatedTop = 0;
let fallbackTop = 0;
for (const [k, v] of sortedTop) {
  console.log(`  ${k.padEnd(28)} ${v}`);
  if (k !== 'comment') {
    totalNonComment += v;
    if (k === 'command_statement') fallbackTop += v;
    else dedicatedTop += v;
  }
}
const pctDed = totalNonComment ? ((dedicatedTop / totalNonComment) * 100).toFixed(1) : '0.0';
const pctFb = totalNonComment ? ((fallbackTop / totalNonComment) * 100).toFixed(1) : '0.0';
const pctGlobalDed = totalGlobalStatements ? ((dedicatedGlobalStatements / totalGlobalStatements) * 100).toFixed(1) : '0.0';
const pctGlobalFb = totalGlobalStatements ? ((fallbackGlobalStatements / totalGlobalStatements) * 100).toFixed(1) : '0.0';
console.log('---');
console.log(`Top-level non-comment: ${totalNonComment} | Dedicated: ${dedicatedTop} (${pctDed}%) | Fallback: ${fallbackTop} (${pctFb}%)`);
console.log(`ALL levels non-comment: ${totalGlobalStatements} | Dedicated: ${dedicatedGlobalStatements} (${pctGlobalDed}%) | Fallback: ${fallbackGlobalStatements} (${pctGlobalFb}%)`);

console.log('\n=== TOP-LEVEL FALLBACK command_statement (top 25) ===');
const sortedFb = [...topLevelFallback.entries()].sort((a, b) => b[1].count - a[1].count);
for (const [k, info] of sortedFb.slice(0, 25)) {
  const blk = info.blocks > 0 ? ` [${info.blocks} block]` : '';
  console.log(`  ${k.padEnd(28)} ${String(info.count).padStart(3)}${blk}   e.g. ${info.example}`);
}

console.log('\n=== NESTED FALLBACK command_statement (by scope) ===');
for (const [scope, mScope] of scopeFallback.entries()) {
  const totalInScope = [...mScope.values()].reduce((s, e) => s + e.count, 0);
  console.log(`\n  [${scope}] (total fallback: ${totalInScope})`);
  const sorted = [...mScope.entries()].sort((a, b) => b[1].count - a[1].count);
  for (const [k, info] of sorted.slice(0, 15)) {
    console.log(`    ${k.padEnd(26)} ${String(info.count).padStart(3)}   e.g. ${info.example}`);
  }
}
