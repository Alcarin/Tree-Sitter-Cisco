# `tree-sitter-cisco` Examples & Query Library

Ready-to-use Tree-sitter queries and runnable scripts for **reverse engineering**, **inventory extraction**, **CIS security auditing**, and **dead-config detection** across Cisco IOS, IOS-XE, IOS-XR, NX-OS, and ASA.

---

## 1. Ready-to-Use `.scm` Queries (`examples/queries/`)

Run any query directly from the CLI:

```bash
# Inventory (hostname, interfaces, IP/VRF/VLAN/switchport, routes, BGP neighbors)
npx tree-sitter query examples/queries/inventory.scm test/fixtures/nxos_switch.cfg

# Security & CIS Benchmark audit (HTTP, SNMP, VTY, secrets, crypto, interface hardening)
npx tree-sitter query examples/queries/security_audit.scm test/fixtures/ios_full_router.cfg

# Cross-references (definitions vs references for ACLs, VRFs, route-maps, policy-maps)
npx tree-sitter query examples/queries/references.scm test/fixtures/ios_full_router.cfg
```

---

## 2. Node.js Analyzer & Security Auditor (`examples/analyze.js`)

Extracts structured JSON inventory (with normalized interface names and expanded VLAN ranges), runs CIS-style security checks, and flags unused ACL/VRF/route-map definitions:

```bash
node examples/analyze.js test/fixtures/ios_full_router.cfg
node examples/analyze.js test/fixtures/nxos_switch.cfg
node examples/analyze.js test/fixtures/asa_firewall.cfg
```

---

## 3. Python AST Extractor (`examples/parse_to_json.py`)

Demonstrates direct AST traversal using `py-tree-sitter`, including `vlan_list` / `vlan_range` expansion into Python integer lists:

```bash
pip install tree-sitter
pip install -e .
python examples/parse_to_json.py test/fixtures/nxos_switch.cfg
```
