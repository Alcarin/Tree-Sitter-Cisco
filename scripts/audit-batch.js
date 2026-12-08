#!/usr/bin/env node
/**
 * @file Batch coverage & error audit script for tree-sitter-cisco.
 *
 * Parses large corpora of Cisco configurations (Batfish testconfigs, Ansible
 * fixtures, test/fixtures, or any custom directory) grouped by dialect
 * (ios, nxos, iosxr, asa) and reports:
 *   1. Parse error rate (files containing ERROR or MISSING nodes) + snippets
 *   2. Dedicated semantic AST node coverage vs fallback `command_statement`
 *   3. Most frequent top-level and nested fallback commands (ranked by file
 *      reach and occurrence count) to guide grammar priorities (80/20 rule)
 *
 * Usage:
 *   node scripts/audit-batch.js
 *   node scripts/audit-batch.js --dialect ios --top 30
 *   node scripts/audit-batch.js --source batfish
 *   node scripts/audit-batch.js --dir path/to/configs --dialect custom
 *   node scripts/audit-batch.js --json report.json
 */

'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// --- CLI argument parsing ---
const args = process.argv.slice(2);
const opts = {
  dialect: 'all',
  source: 'all',
  top: 20,
  nestedTop: 10,
  maxErrors: 15,
  dir: null,
  json: null,
};

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--dialect' && args[i + 1]) opts.dialect = args[++i].toLowerCase();
  else if (a === '--source' && args[i + 1]) opts.source = args[++i].toLowerCase();
  else if (a === '--top' && args[i + 1]) opts.top = parseInt(args[++i], 10) || 20;
  else if (a === '--nested-top' && args[i + 1]) opts.nestedTop = parseInt(args[++i], 10) || 10;
  else if (a === '--max-errors' && args[i + 1]) opts.maxErrors = parseInt(args[++i], 10) || 15;
  else if (a === '--dir' && args[i + 1]) opts.dir = path.resolve(args[++i]);
  else if (a === '--json' && args[i + 1]) opts.json = path.resolve(args[++i]);
  else if (a === '--help' || a === '-h') {
    console.log([
      'Usage: node scripts/audit-batch.js [options]',
      '  --dialect <all|ios|nxos|iosxr|asa>   Filter by dialect (default: all)',
      '  --source <all|batfish|ansible|fixtures>  Filter by source (default: all)',
      '  --dir <path>                         Audit a custom directory of config files',
      '  --top <N>                            Top N top-level fallbacks (default: 20)',
      '  --nested-top <N>                     Top N nested fallbacks per scope (default: 10)',
      '  --max-errors <N>                     Max error files shown per dialect (default: 15)',
      '  --json <file>                        Write full JSON report to file',
    ].join('\n'));
    process.exit(0);
  }
}

// --- Tree-sitter CLI resolution ---
function resolveTreeSitterBin() {
  const localBin = path.join(
    ROOT,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'tree-sitter.cmd' : 'tree-sitter'
  );
  if (fs.existsSync(localBin)) {
    return { cmd: localBin, prefixArgs: [] };
  }
  return {
    cmd: process.platform === 'win32' ? 'npx.cmd' : 'npx',
    prefixArgs: ['tree-sitter'],
  };
}

const TS_BIN = resolveTreeSitterBin();

function runTreeSitterParse(filePaths) {
  const tmpFile = path.join(
    os.tmpdir(),
    `ts-cisco-batch-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`
  );
  fs.writeFileSync(tmpFile, filePaths.join('\n') + '\n', 'utf8');
  try {
    const isWin = process.platform === 'win32';
    const cmd = isWin ? 'cmd.exe' : TS_BIN.cmd;
    const argsList = isWin
      ? ['/d', '/c', TS_BIN.cmd, ...TS_BIN.prefixArgs, 'parse', '--paths', tmpFile]
      : [...TS_BIN.prefixArgs, 'parse', '--paths', tmpFile];
    const res = spawnSync(cmd, argsList, {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 128 * 1024 * 1024,
    });
    if (res.error) {
      throw res.error;
    }
    return res.stdout || '';
  } finally {
    try { fs.unlinkSync(tmpFile); } catch (_) { /* ignore */ }
  }
}

// --- File discovery & filtering ---
const EXCLUDE_NAMES = new Set([
  'BUILD.bazel', 'BUILD', 'README.md', 'README', '__init__.py', '.DS_Store',
]);
const EXCLUDE_EXTS = new Set([
  '.py', '.md', '.json', '.yaml', '.yml', '.xml', '.java', '.js', '.ts',
  '.bazel', '.sh', '.bat', '.ps1', '.png', '.jpg', '.gz', '.zip',
]);

function isValidTextConfig(filePath) {
  const base = path.basename(filePath);
  if (EXCLUDE_NAMES.has(base)) return false;
  const ext = path.extname(base).toLowerCase();
  if (EXCLUDE_EXTS.has(ext)) return false;

  let buf;
  try {
    buf = fs.readFileSync(filePath);
  } catch (_) {
    return false;
  }
  if (buf.length === 0) return false;
  // Skip binary / UTF-16 / non-UTF8 files (e.g., Batfish encoding_test)
  for (let i = 0; i < Math.min(buf.length, 4096); i++) {
    if (buf[i] === 0) return false;
  }
  const text = buf.toString('utf8');
  if (text.includes('\uFFFD')) return false;
  return true;
}

function walkFiles(dir, predicate = () => true) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  const stack = [dir];
  while (stack.length > 0) {
    const cur = stack.pop();
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile() && predicate(full) && isValidTextConfig(full)) {
        out.push(full);
      }
    }
  }
  out.sort();
  return out;
}

function collectCorpus() {
  if (opts.dir) {
    const label = opts.dialect === 'all' ? 'custom' : opts.dialect;
    return { [label]: walkFiles(opts.dir) };
  }

  const corpus = { ios: [], nxos: [], iosxr: [], asa: [] };

  const batfishDirs = {
    ios: path.join(ROOT, '.src', 'batfish', 'projects', 'batfish', 'src', 'test', 'resources', 'org', 'batfish', 'grammar', 'cisco', 'testconfigs'),
    nxos: path.join(ROOT, '.src', 'batfish', 'projects', 'batfish', 'src', 'test', 'resources', 'org', 'batfish', 'vendor', 'cisco_nxos', 'grammar', 'testconfigs'),
    iosxr: path.join(ROOT, '.src', 'batfish', 'projects', 'batfish', 'src', 'test', 'resources', 'org', 'batfish', 'grammar', 'cisco_xr', 'testconfigs'),
    asa: path.join(ROOT, '.src', 'batfish', 'projects', 'batfish', 'src', 'test', 'resources', 'org', 'batfish', 'grammar', 'cisco_asa', 'testconfigs'),
  };

  const ansibleDirs = {
    ios: path.join(ROOT, '.src', 'cisco.ios', 'tests'),
    nxos: path.join(ROOT, '.src', 'cisco.nxos', 'tests'),
    iosxr: path.join(ROOT, '.src', 'cisco.iosxr', 'tests'),
    asa: path.join(ROOT, '.src', 'cisco.asa', 'tests'),
  };

  const fixtureFiles = {
    ios: [
      path.join(ROOT, 'test', 'fixtures', 'ios_full_router.cfg'),
      path.join(ROOT, 'test', 'fixtures', 'iosxe_enterprise_core.cfg'),
    ],
    nxos: [path.join(ROOT, 'test', 'fixtures', 'nxos_switch.cfg')],
    iosxr: [path.join(ROOT, 'test', 'fixtures', 'iosxr_router.cfg')],
    asa: [path.join(ROOT, 'test', 'fixtures', 'asa_firewall.cfg')],
  };

  const wantSource = (s) => opts.source === 'all' || opts.source === s;

  for (const dialect of Object.keys(corpus)) {
    if (opts.dialect !== 'all' && opts.dialect !== dialect) continue;

    if (wantSource('fixtures')) {
      for (const f of fixtureFiles[dialect]) {
        if (fs.existsSync(f)) corpus[dialect].push(f);
      }
    }
    if (wantSource('batfish')) {
      corpus[dialect].push(...walkFiles(batfishDirs[dialect]));
    }
    if (wantSource('ansible')) {
      corpus[dialect].push(
        ...walkFiles(ansibleDirs[dialect], (full) => {
          const base = path.basename(full).toLowerCase();
          if (!base.endsWith('.cfg')) return false;
          if (
            base.includes('show_') ||
            base.includes('_facts_') ||
            base.includes('inventory') ||
            base.startsWith('shzone') ||
            base.startsWith('shda') ||
            base === 'parsed.cfg' ||
            base === '_parsed.cfg'
          ) {
            return false;
          }
          // Skip JSON-formatted Ansible fixtures masquerading as .cfg
          try {
            const head = fs.readFileSync(full, 'utf8').trimStart();
            if (head.startsWith('{') || head.startsWith('[') || head.startsWith('VLAN Name')) {
              return false;
            }
          } catch (_) {
            return false;
          }
          return true;
        })
      );
    }
  }

  return corpus;
}

// --- AST analysis logic (aligned with scripts/audit-coverage.js) ---
const TWO_WORD_PREFIXES = new Set([
  'ip', 'ipv6', 'aaa', 'crypto', 'service', 'snmp-server', 'logging', 'ntp',
  'flow', 'line', 'archive', 'key', 'parameter-map', 'tacacs', 'radius',
  'control-plane', 'spanning-tree', 'clock', 'boot', 'license', 'voice',
  'dial-peer', 'bba-group', 'vpdn', 'vpdn-group', 'multilink', 'redundancy',
  'event', 'enable', 'object', 'object-group', 'route-policy', 'prefix-set',
  'community-set', 'as-path-set', 'policy-map', 'class-map', 'router',
  'interface', 'switchport', 'channel-group', 'address-family', 'mpls',
  'segment-routing', 'l2vpn', 'evpn', 'vpc', 'feature', 'vrf', 'nat',
  'access-list', 'route-map', 'tunnel-group', 'group-policy', 'failover',
]);

const CONTAINER_SCOPES = new Set([
  'config_file', 'block', 'interface_body', 'router_body', 'vrf_body',
  'route_policy_body', 'rpl_set_body', 'ntp_body', 'access_list_body', 'route_map_body',
  'line_body', 'vlan_body', 'class_map_body', 'policy_map_body', 'crypto_body',
  'object_body', 'tacacs_server_body', 'aaa_group_body', 'dhcp_pool_body',
  'key_chain_body', 'key_body',
]);

const RE_NODE = /^(\s*)(?:([a-zA-Z0-9_]+):\s*)?\(([a-zA-Z0-9_]+)\s+\[(\d+),\s*(\d+)\]\s*-\s*\[(\d+),\s*(\d+)\]/;
const RE_ERROR = /^\s*(?:[a-zA-Z0-9_]+:\s*)?\((ERROR|MISSING)\b[^\[]*\[(\d+),\s*(\d+)\]/;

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

function splitParseTrees(stdout) {
  const trees = [];
  let current = [];
  for (const line of stdout.split(/\r?\n/)) {
    if (line.startsWith('(config_file ')) {
      if (current.length > 0) trees.push(current);
      current = [line];
    } else if (current.length > 0) {
      // Stop appending summary lines printed after the tree by tree-sitter CLI
      if (line.startsWith('(') || line.startsWith(' ')) {
        current.push(line);
      }
    }
  }
  if (current.length > 0) trees.push(current);
  return trees;
}

function analyzeFileTree(filePath, treeLines, agg) {
  const relPath = path.relative(ROOT, filePath).replace(/\\/g, '/');
  const srcLines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);

  agg.files++;
  agg.totalLines += srcLines.length;

  const stack = [];
  let errorCount = 0;
  let firstError = null;
  const seenTopKeys = new Set();
  const seenScopeKeys = new Set();

  for (const rawLine of treeLines) {
    const errMatch = rawLine.match(RE_ERROR);
    if (errMatch) {
      errorCount++;
      if (!firstError) {
        const row = parseInt(errMatch[2], 10);
        firstError = {
          kind: errMatch[1],
          line: row + 1,
          text: (srcLines[row] || '').trim().slice(0, 100),
        };
      }
      continue;
    }

    const m = rawLine.match(RE_NODE);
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

    if (parent && parent.type === 'config_file' && type !== 'comment') {
      agg.topTotal++;
      if (type === 'command_statement') agg.topFallback++;
      else agg.topDedicated++;
    }

    if (parent && CONTAINER_SCOPES.has(parent.type) && type !== 'comment') {
      agg.allTotal++;
      if (type === 'command_statement') agg.allFallback++;
      else agg.allDedicated++;
    }

    if (type === 'command_statement') {
      const parentType = parent ? parent.type : 'root';
      const text = (srcLines[startRow] || '').trim();
      const key = extractHeadKey(text);
      if (parentType === 'config_file') {
        if (!agg.topLevelFallback.has(key)) {
          agg.topLevelFallback.set(key, {
            count: 0,
            files: 0,
            blocks: 0,
            example: `${path.basename(filePath)}:${startRow + 1}: ${text.slice(0, 80)}`,
          });
        }
        const entry = agg.topLevelFallback.get(key);
        entry.count++;
        if (endRow > startRow + 1) entry.blocks++;
        if (!seenTopKeys.has(key)) {
          seenTopKeys.add(key);
          entry.files++;
        }
      } else {
        if (!agg.scopeFallback.has(parentType)) {
          agg.scopeFallback.set(parentType, new Map());
        }
        const mScope = agg.scopeFallback.get(parentType);
        if (!mScope.has(key)) {
          mScope.set(key, {
            count: 0,
            files: 0,
            example: `${path.basename(filePath)}:${startRow + 1}: ${text.slice(0, 80)}`,
          });
        }
        const entry = mScope.get(key);
        entry.count++;
        const sk = `${parentType}\0${key}`;
        if (!seenScopeKeys.has(sk)) {
          seenScopeKeys.add(sk);
          entry.files++;
        }
      }
    }
  }

  if (errorCount > 0) {
    agg.errorFiles.push({
      file: relPath,
      errorCount,
      firstError,
    });
  } else {
    agg.cleanFiles++;
  }
}

function createDialectAgg() {
  return {
    files: 0,
    cleanFiles: 0,
    totalLines: 0,
    topTotal: 0,
    topDedicated: 0,
    topFallback: 0,
    allTotal: 0,
    allDedicated: 0,
    allFallback: 0,
    errorFiles: [],
    topLevelFallback: new Map(),
    scopeFallback: new Map(),
  };
}

function auditDialect(dialect, filePaths) {
  const agg = createDialectAgg();
  const CHUNK_SIZE = 50;

  for (let i = 0; i < filePaths.length; i += CHUNK_SIZE) {
    const chunk = filePaths.slice(i, i + CHUNK_SIZE);
    const stdout = runTreeSitterParse(chunk);
    const trees = splitParseTrees(stdout);

    if (trees.length === chunk.length) {
      for (let j = 0; j < chunk.length; j++) {
        analyzeFileTree(chunk[j], trees[j], agg);
      }
    } else {
      // Fallback to per-file parse if a file caused misaligned output
      for (const f of chunk) {
        const singleOut = runTreeSitterParse([f]);
        const singleTrees = splitParseTrees(singleOut);
        if (singleTrees.length >= 1) {
          analyzeFileTree(f, singleTrees[0], agg);
        } else {
          agg.files++;
          agg.errorFiles.push({
            file: path.relative(ROOT, f).replace(/\\/g, '/'),
            errorCount: 1,
            firstError: { kind: 'PARSE_FAIL', line: 1, text: '<no AST produced>' },
          });
        }
      }
    }
  }

  return agg;
}

// --- Reporting ---
function pct(num, den) {
  return den ? ((num / den) * 100).toFixed(1) + '%' : 'n/a';
}

function printSummaryTable(results) {
  console.log('\n=========================================================================================');
  console.log('BATCH COVERAGE & PARSE ERROR SUMMARY');
  console.log('=========================================================================================');
  const hdr = [
    'Dialect'.padEnd(10),
    'Files'.padStart(6),
    'Clean'.padStart(6),
    'Err'.padStart(5),
    'Clean%'.padStart(8),
    'Lines'.padStart(8),
    'Top-Ded%'.padStart(10),
    'All-Ded%'.padStart(10),
  ].join('  ');
  console.log(hdr);
  console.log('-'.repeat(hdr.length));

  let totFiles = 0, totClean = 0, totErr = 0, totLines = 0;
  let totTop = 0, totTopDed = 0, totAll = 0, totAllDed = 0;

  for (const [dialect, agg] of Object.entries(results)) {
    if (agg.files === 0) continue;
    totFiles += agg.files;
    totClean += agg.cleanFiles;
    totErr += agg.errorFiles.length;
    totLines += agg.totalLines;
    totTop += agg.topTotal;
    totTopDed += agg.topDedicated;
    totAll += agg.allTotal;
    totAllDed += agg.allDedicated;

    console.log([
      dialect.toUpperCase().padEnd(10),
      String(agg.files).padStart(6),
      String(agg.cleanFiles).padStart(6),
      String(agg.errorFiles.length).padStart(5),
      pct(agg.cleanFiles, agg.files).padStart(8),
      String(agg.totalLines).padStart(8),
      pct(agg.topDedicated, agg.topTotal).padStart(10),
      pct(agg.allDedicated, agg.allTotal).padStart(10),
    ].join('  '));
  }

  console.log('-'.repeat(hdr.length));
  console.log([
    'TOTAL'.padEnd(10),
    String(totFiles).padStart(6),
    String(totClean).padStart(6),
    String(totErr).padStart(5),
    pct(totClean, totFiles).padStart(8),
    String(totLines).padStart(8),
    pct(totTopDed, totTop).padStart(10),
    pct(totAllDed, totAll).padStart(10),
  ].join('  '));
}

function printDialectDetails(dialect, agg) {
  if (agg.files === 0) return;

  console.log(`\n\n#########################################################################################`);
  console.log(`DIALECT: ${dialect.toUpperCase()}  (${agg.files} files, ${agg.totalLines} lines)`);
  console.log(`#########################################################################################`);

  // 1. Parse errors
  console.log(`\n--- PARSE ERRORS (${agg.errorFiles.length}/${agg.files} files) ---`);
  if (agg.errorFiles.length === 0) {
    console.log('  None (100% clean parse!)');
  } else {
    const sortedErrs = [...agg.errorFiles].sort((a, b) => b.errorCount - a.errorCount);
    for (const e of sortedErrs.slice(0, opts.maxErrors)) {
      const fe = e.firstError;
      console.log(`  [${String(e.errorCount).padStart(3)} err] ${e.file}  (L${fe.line} ${fe.kind}: ${fe.text})`);
    }
    if (sortedErrs.length > opts.maxErrors) {
      console.log(`  ... and ${sortedErrs.length - opts.maxErrors} more files with errors`);
    }
  }

  // 2. Top-level fallback commands (ranked by file reach, then occurrences)
  console.log(`\n--- TOP-LEVEL FALLBACK command_statement (top ${opts.top}, sorted by file reach) ---`);
  const sortedTop = [...agg.topLevelFallback.entries()]
    .sort((a, b) => b[1].files - a[1].files || b[1].count - a[1].count);
  for (const [key, info] of sortedTop.slice(0, opts.top)) {
    const blk = info.blocks > 0 ? ` [${info.blocks} blk]` : '';
    console.log(
      `  ${key.padEnd(28)} ${String(info.files).padStart(3)} files | ${String(info.count).padStart(4)} hits${blk.padEnd(11)} e.g. ${info.example}`
    );
  }

  // 3. Nested fallback commands (top scopes)
  console.log(`\n--- NESTED FALLBACK command_statement (top scopes) ---`);
  const sortedScopes = [...agg.scopeFallback.entries()]
    .map(([scope, map]) => ({
      scope,
      map,
      totalHits: [...map.values()].reduce((s, e) => s + e.count, 0),
    }))
    .sort((a, b) => b.totalHits - a.totalHits);

  for (const { scope, map, totalHits } of sortedScopes.slice(0, 6)) {
    console.log(`\n  [${scope}] (${totalHits} total fallback statements)`);
    const sorted = [...map.entries()]
      .sort((a, b) => b[1].files - a[1].files || b[1].count - a[1].count);
    for (const [key, info] of sorted.slice(0, opts.nestedTop)) {
      console.log(
        `    ${key.padEnd(26)} ${String(info.files).padStart(3)} files | ${String(info.count).padStart(4)} hits   e.g. ${info.example}`
      );
    }
  }
}

function serializeResults(results) {
  const out = {};
  for (const [dialect, agg] of Object.entries(results)) {
    out[dialect] = {
      files: agg.files,
      cleanFiles: agg.cleanFiles,
      errorFileCount: agg.errorFiles.length,
      totalLines: agg.totalLines,
      topLevel: {
        total: agg.topTotal,
        dedicated: agg.topDedicated,
        fallback: agg.topFallback,
      },
      allLevels: {
        total: agg.allTotal,
        dedicated: agg.allDedicated,
        fallback: agg.allFallback,
      },
      errorFiles: agg.errorFiles,
      topLevelFallback: [...agg.topLevelFallback.entries()]
        .map(([key, v]) => ({ key, ...v }))
        .sort((a, b) => b.files - a.files || b.count - a.count),
      scopeFallback: Object.fromEntries(
        [...agg.scopeFallback.entries()].map(([scope, map]) => [
          scope,
          [...map.entries()]
            .map(([key, v]) => ({ key, ...v }))
            .sort((a, b) => b.files - a.files || b.count - a.count),
        ])
      ),
    };
  }
  return out;
}

// --- Main ---
const t0 = Date.now();
const corpus = collectCorpus();
const totalFound = Object.values(corpus).reduce((s, arr) => s + arr.length, 0);

if (totalFound === 0) {
  console.error('No configuration files found for the selected source/dialect.');
  process.exit(1);
}

console.log(`Auditing ${totalFound} configuration files (source=${opts.source}, dialect=${opts.dialect})...`);
const results = {};
for (const [dialect, files] of Object.entries(corpus)) {
  if (files.length === 0) continue;
  results[dialect] = auditDialect(dialect, files);
}

printSummaryTable(results);
for (const [dialect, agg] of Object.entries(results)) {
  printDialectDetails(dialect, agg);
}

if (opts.json) {
  fs.writeFileSync(opts.json, JSON.stringify(serializeResults(results), null, 2), 'utf8');
  console.log(`\nJSON report written to: ${opts.json}`);
}

console.log(`\nCompleted in ${((Date.now() - t0) / 1000).toFixed(2)}s.`);
