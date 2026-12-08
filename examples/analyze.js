#!/usr/bin/env node
/**
 * @file End-to-end Cisco configuration analyzer & security auditor (Node.js).
 *
 * Uses `tree-sitter query` with the bundled `.scm` query library under
 * `examples/queries/` so it works out of the box with zero extra dependencies.
 *
 * Features demonstrated:
 *   1. VLAN list & range expansion (`10,20,30-32` -> `[10, 20, 30, 31, 32]`)
 *   2. Interface abbreviation normalization (`Gi0/1` -> `GigabitEthernet0/1`)
 *   3. Structured JSON inventory (hostname, interfaces, VLANs, routes)
 *   4. CIS-style security findings (HTTP server, Telnet on VTY, weak crypto,
 *      type-7/cleartext passwords, SNMP without ACL or RW)
 *   5. Dead-config / orphan ACL & VRF detection via cross-reference analysis
 *
 * Usage:
 *   node examples/analyze.js test/fixtures/ios_full_router.cfg
 *   node examples/analyze.js test/fixtures/nxos_switch.cfg
 */

'use strict';

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const cfgArg = process.argv[2] || 'test/fixtures/ios_full_router.cfg';
const cfgPath = path.resolve(cfgArg);
if (!fs.existsSync(cfgPath)) {
  console.error(`Error: file not found: ${cfgPath}`);
  process.exit(1);
}

const sourceLines = fs.readFileSync(cfgPath, 'utf8').split(/\r?\n/);

const INTERFACE_LONG_NAMES = [
  [/^Hu(?=\d)/i, 'HundredGigabitEthernet'],
  [/^Fo(?=\d)/i, 'FortyGigabitEthernet'],
  [/^Twe(?=\d)/i, 'TwentyFiveGigabitEthernet'],
  [/^Te(?=\d)/i, 'TenGigabitEthernet'],
  [/^Gi(?=\d)/i, 'GigabitEthernet'],
  [/^Fa(?=\d)/i, 'FastEthernet'],
  [/^Eth?(?=\d)/i, 'Ethernet'],
  [/^Po(?=\d)/i, 'Port-channel'],
  [/^BE(?=\d)/i, 'Bundle-Ether'],
  [/^Lo(?=\d)/i, 'Loopback'],
  [/^Vl(?=\d)/i, 'Vlan'],
  [/^Tu(?=\d)/i, 'Tunnel'],
  [/^Se(?=\d)/i, 'Serial'],
  [/^Di(?=\d)/i, 'Dialer'],
  [/^Nu(?=\d)/i, 'Null'],
];

function normalizeInterface(name) {
  for (const [re, full] of INTERFACE_LONG_NAMES) {
    if (re.test(name)) return name.replace(re, full);
  }
  return name;
}

function expandVlanList(text) {
  const ids = new Set();
  for (const part of text.split(',')) {
    const trimmed = part.trim();
    const m = trimmed.match(/^(\d+)-(\d+)$/);
    if (m) {
      const start = parseInt(m[1], 10);
      const end = parseInt(m[2], 10);
      for (let v = start; v <= end && v <= 4094; v++) ids.add(v);
    } else if (/^\d+$/.test(trimmed)) {
      ids.add(parseInt(trimmed, 10));
    }
  }
  return [...ids].sort((a, b) => a - b);
}

function runQuery(queryRelPath) {
  const queryPath = path.resolve(__dirname, queryRelPath);
  const out = process.platform === 'win32'
    ? execFileSync('cmd.exe', ['/d', '/c', 'npx', 'tree-sitter', 'query', queryPath, cfgPath], {
        encoding: 'utf8',
        maxBuffer: 20 * 1024 * 1024,
      })
    : execFileSync('npx', ['tree-sitter', 'query', queryPath, cfgPath], {
        encoding: 'utf8',
        maxBuffer: 20 * 1024 * 1024,
      });

  // Parse `tree-sitter query` output lines:
  //   pattern: N
  //     capture: 0 - name, start: (r, c), end: (r, c), text: `...`
  const matches = [];
  let current = null;
  const rePattern = /^\s*pattern:\s*(\d+)/;
  const reCapture = /^\s*capture:\s*\d+\s*-\s*([^,]+),\s*start:\s*\((\d+),\s*(\d+)\),\s*end:\s*\((\d+),\s*(\d+)\)(?:,\s*text:\s*`(.*)`)?/;

  for (const line of out.split(/\r?\n/)) {
    const mp = line.match(rePattern);
    if (mp) {
      current = { pattern: parseInt(mp[1], 10), captures: {} };
      matches.push(current);
      continue;
    }
    const mc = line.match(reCapture);
    if (mc && current) {
      const name = mc[1].trim();
      const startRow = parseInt(mc[2], 10);
      const startCol = parseInt(mc[3], 10);
      const endRow = parseInt(mc[4], 10);
      const endCol = parseInt(mc[5], 10);
      let text = mc[6];
      if (text === undefined) {
        text = startRow === endRow
          ? (sourceLines[startRow] || '').slice(startCol, endCol)
          : (sourceLines[startRow] || '').slice(startCol).trim();
      }
      if (!current.captures[name]) current.captures[name] = [];
      current.captures[name].push({ row: startRow + 1, text });
    }
  }
  return matches;
}

// 1. Inventory extraction
const invMatches = runQuery('queries/inventory.scm');
const inventory = {
  file: path.relative(process.cwd(), cfgPath),
  hostname: null,
  version: null,
  vlans: {},
  interfaces: {},
  staticRoutes: [],
};

for (const { captures } of invMatches) {
  if (captures['device.hostname']) inventory.hostname = captures['device.hostname'][0].text;
  if (captures['device.version']) inventory.version = captures['device.version'][0].text;

  if (captures['interface.name']) {
    const rawName = captures['interface.name'][0].text;
    const norm = normalizeInterface(rawName);
    if (!inventory.interfaces[norm]) {
      inventory.interfaces[norm] = {
        rawName,
        description: null,
        vrf: null,
        ipv4: [],
        ipv6: [],
        switchportMode: null,
        accessVlan: null,
        trunkVlans: [],
        shutdown: false,
      };
    }
    const iface = inventory.interfaces[norm];
    if (captures['interface.description']) iface.description = captures['interface.description'][0].text;
    if (captures['interface.vrf']) iface.vrf = captures['interface.vrf'][0].text;
    if (captures['interface.ipv4']) {
      const ip = captures['interface.ipv4'][0].text;
      const mask = captures['interface.mask'] ? captures['interface.mask'][0].text : null;
      const entry = mask ? `${ip} ${mask}` : ip;
      if (!iface.ipv4.includes(entry)) iface.ipv4.push(entry);
    }
    if (captures['interface.ipv6']) {
      const ip6 = captures['interface.ipv6'][0].text;
      if (!iface.ipv6.includes(ip6)) iface.ipv6.push(ip6);
    }
    if (captures['interface.switchport_mode']) iface.switchportMode = captures['interface.switchport_mode'][0].text;
    if (captures['interface.vlan']) iface.accessVlan = parseInt(captures['interface.vlan'][0].text, 10) || captures['interface.vlan'][0].text;
    if (captures['interface.trunk_vlans']) {
      const expanded = expandVlanList(captures['interface.trunk_vlans'][0].text);
      iface.trunkVlans = [...new Set([...iface.trunkVlans, ...expanded])].sort((a, b) => a - b);
    }
    if (captures['interface.shutdown']) {
      const txt = captures['interface.shutdown'][0].text.trim().toLowerCase();
      iface.shutdown = !txt.startsWith('no ');
    }
  }

  if (captures['vlan.list']) {
    const ids = expandVlanList(captures['vlan.list'][0].text);
    const vName = captures['vlan.name'] ? captures['vlan.name'][0].text : null;
    for (const id of ids) {
      if (!inventory.vlans[id]) inventory.vlans[id] = vName;
      else if (vName) inventory.vlans[id] = vName;
    }
  }

  if (captures['route.destination']) {
    inventory.staticRoutes.push({
      vrf: captures['route.vrf'] ? captures['route.vrf'][0].text : 'global',
      destination: captures['route.destination'][0].text,
      mask: captures['route.mask'] ? captures['route.mask'][0].text : null,
      interface: captures['route.interface'] ? normalizeInterface(captures['route.interface'][0].text) : null,
      nextHop: captures['route.next_hop'] ? captures['route.next_hop'][0].text : null,
      distance: captures['route.distance'] ? parseInt(captures['route.distance'][0].text, 10) : null,
    });
  }
}

// 2. Security audit findings
const secMatches = runQuery('queries/security_audit.scm');
const findings = [];
const WEAK_CRYPTO = new Set(['des', '3des', 'md5', 'sha', 'sha1', '1', '2', '5']);

for (const { captures } of secMatches) {
  if (captures['audit.http']) {
    const stmt = captures['audit.http'][0];
    const mod = captures['audit.http_modifier'] ? captures['audit.http_modifier'][0].text.toLowerCase() : '';
    if (/\bip\s+http\s+server\b/i.test(stmt.text) && mod !== 'no') {
      findings.push({ severity: 'HIGH', line: stmt.row, rule: 'CIS-HTTP-CLEARTEXT', message: 'Cleartext HTTP server is enabled (`ip http server`).' });
    }
  }
  if (captures['audit.line_transport_proto']) {
    for (const p of captures['audit.line_transport_proto']) {
      if (p.text.toLowerCase() === 'telnet') {
        findings.push({ severity: 'HIGH', line: p.row, rule: 'CIS-VTY-TELNET', message: 'Telnet transport allowed on line.' });
      }
    }
  }
  if (captures['audit.snmp_v2c']) {
    const stmt = captures['audit.snmp_v2c'][0];
    if (/\bRW\b/i.test(stmt.text)) {
      findings.push({ severity: 'HIGH', line: stmt.row, rule: 'CIS-SNMP-RW', message: 'SNMP read-write (RW) community configured.' });
    }
    if (!captures['audit.snmp_acl']) {
      findings.push({ severity: 'MEDIUM', line: stmt.row, rule: 'CIS-SNMP-NO-ACL', message: `SNMP community '${captures['audit.snmp_community'][0].text}' has no ACL restriction.` });
    }
  }
  for (const key of ['audit.enable_enc', 'audit.user_enc', 'audit.tacacs_key_enc', 'audit.key_string_enc', 'audit.line_pass_enc']) {
    if (captures[key]) {
      const enc = captures[key][0];
      if (enc.text === '0' || enc.text === '7') {
        findings.push({ severity: 'MEDIUM', line: enc.row, rule: 'CIS-WEAK-PASSWORD-TYPE', message: `Weak password encryption type ${enc.text} detected.` });
      }
    }
  }
  for (const key of ['audit.crypto_enc', 'audit.crypto_hash', 'audit.crypto_dh_group']) {
    if (captures[key]) {
      const alg = captures[key][0];
      if (WEAK_CRYPTO.has(alg.text.toLowerCase())) {
        findings.push({ severity: 'HIGH', line: alg.row, rule: 'CIS-WEAK-CRYPTO', message: `Weak cryptographic parameter '${alg.text}'.` });
      }
    }
  }
}

// 3. Cross-reference (orphan / dead config detection)
const refMatches = runQuery('queries/references.scm');
const defs = { acl: new Set(), vrf: new Set(), route_map: new Set(), policy_map: new Set() };
const refs = { acl: new Set(), vrf: new Set(), route_map: new Set(), policy_map: new Set() };

for (const { captures } of refMatches) {
  for (const kind of Object.keys(defs)) {
    if (captures[`def.${kind}`]) defs[kind].add(captures[`def.${kind}`][0].text);
    if (captures[`ref.${kind}`]) refs[kind].add(captures[`ref.${kind}`][0].text);
  }
}

const unused = {};
for (const kind of Object.keys(defs)) {
  const orphans = [...defs[kind]].filter((name) => !refs[kind].has(name));
  if (orphans.length > 0) unused[kind] = orphans;
}

const report = {
  inventory,
  securityFindings: findings,
  unusedDefinitions: unused,
};

console.log(JSON.stringify(report, null, 2));
