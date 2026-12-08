#!/usr/bin/env python3
"""
Example: Parse a Cisco configuration into structured JSON using py-tree-sitter.

Prerequisites:
    pip install tree-sitter
    pip install -e .    # from the tree-sitter-cisco repository root

Usage:
    python examples/parse_to_json.py test/fixtures/nxos_switch.cfg
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import tree_sitter_cisco as tscisco
from tree_sitter import Language, Node, Parser

INTERFACE_LONG_NAMES = [
    (re.compile(r"^Hu(?=\d)", re.I), "HundredGigabitEthernet"),
    (re.compile(r"^Fo(?=\d)", re.I), "FortyGigabitEthernet"),
    (re.compile(r"^Twe(?=\d)", re.I), "TwentyFiveGigabitEthernet"),
    (re.compile(r"^Te(?=\d)", re.I), "TenGigabitEthernet"),
    (re.compile(r"^Gi(?=\d)", re.I), "GigabitEthernet"),
    (re.compile(r"^Fa(?=\d)", re.I), "FastEthernet"),
    (re.compile(r"^Eth?(?=\d)", re.I), "Ethernet"),
    (re.compile(r"^Po(?=\d)", re.I), "Port-channel"),
    (re.compile(r"^BE(?=\d)", re.I), "Bundle-Ether"),
    (re.compile(r"^Lo(?=\d)", re.I), "Loopback"),
    (re.compile(r"^Vl(?=\d)", re.I), "Vlan"),
    (re.compile(r"^Tu(?=\d)", re.I), "Tunnel"),
    (re.compile(r"^Se(?=\d)", re.I), "Serial"),
    (re.compile(r"^Di(?=\d)", re.I), "Dialer"),
    (re.compile(r"^Nu(?=\d)", re.I), "Null"),
]


def normalize_interface(name: str) -> str:
    for pattern, full in INTERFACE_LONG_NAMES:
        if pattern.match(name):
            return pattern.sub(full, name)
    return name


def node_text(node: Node | None) -> str | None:
    return node.text.decode("utf-8") if node is not None else None


def expand_vlan_list(vlan_list_node: Node | None) -> list[int]:
    """Expand a `vlan_list` AST node (containing `number` and `vlan_range`) into sorted ints."""
    if vlan_list_node is None:
        return []
    vlans: set[int] = set()
    for child in vlan_list_node.named_children:
        if child.type == "number":
            vlans.add(int(child.text.decode("utf-8")))
        elif child.type == "vlan_range":
            start = int(child.child_by_field_name("start").text.decode("utf-8"))
            end = int(child.child_by_field_name("end").text.decode("utf-8"))
            vlans.update(range(start, min(end, 4094) + 1))
    return sorted(vlans)


def parse_cisco_config(path: Path) -> dict:
    language = Language(tscisco.language())
    parser = Parser(language)
    tree = parser.parse(path.read_bytes())
    root = tree.root_node

    result: dict = {
        "file": str(path),
        "has_errors": root.has_error,
        "hostname": None,
        "vlans": {},
        "interfaces": {},
        "static_routes": [],
    }

    for node in root.named_children:
        if node.type == "hostname_statement":
            result["hostname"] = node_text(node.child_by_field_name("name"))

        elif node.type == "vlan_block":
            id_node = node.child_by_field_name("id")
            vlan_ids = expand_vlan_list(id_node) if id_node and id_node.type == "vlan_list" else []
            vlan_name = None
            body = node.child_by_field_name("body")
            if body:
                for child in body.named_children:
                    if child.type == "vlan_name_statement":
                        vlan_name = node_text(child.child_by_field_name("name"))
            for vid in vlan_ids:
                result["vlans"][vid] = vlan_name or result["vlans"].get(vid)

        elif node.type == "interface_block":
            raw_name = node_text(node.child_by_field_name("name")) or ""
            norm_name = normalize_interface(raw_name)
            iface = {
                "raw_name": raw_name,
                "description": None,
                "vrf": None,
                "ipv4": [],
                "ipv6": [],
                "switchport_mode": None,
                "access_vlan": None,
                "trunk_vlans": [],
                "shutdown": False,
            }
            body = node.child_by_field_name("body")
            if body:
                for stmt in body.named_children:
                    if stmt.type == "description_statement":
                        iface["description"] = node_text(stmt.child_by_field_name("text"))
                    elif stmt.type == "vrf_forwarding_statement":
                        iface["vrf"] = node_text(stmt.child_by_field_name("vrf"))
                    elif stmt.type in ("ip_address_statement", "ipv4_address_statement"):
                        addr = node_text(stmt.child_by_field_name("address"))
                        mask = node_text(stmt.child_by_field_name("mask"))
                        if addr:
                            iface["ipv4"].append(f"{addr} {mask}" if mask else addr)
                    elif stmt.type == "ipv6_address_statement":
                        addr = node_text(stmt.child_by_field_name("address"))
                        if addr:
                            iface["ipv6"].append(addr)
                    elif stmt.type == "switchport_statement":
                        mode = node_text(stmt.child_by_field_name("mode"))
                        if mode:
                            iface["switchport_mode"] = mode
                        vlan = node_text(stmt.child_by_field_name("vlan"))
                        if vlan:
                            iface["access_vlan"] = int(vlan) if vlan.isdigit() else vlan
                        vlans_node = stmt.child_by_field_name("vlans")
                        if vlans_node:
                            iface["trunk_vlans"] = sorted(
                                set(iface["trunk_vlans"]) | set(expand_vlan_list(vlans_node))
                            )
                    elif stmt.type == "shutdown_statement":
                        mod = node_text(stmt.child_by_field_name("modifier"))
                        iface["shutdown"] = mod is None
            result["interfaces"][norm_name] = iface

        elif node.type == "static_route_statement":
            result["static_routes"].append(
                {
                    "vrf": node_text(node.child_by_field_name("vrf")) or "global",
                    "destination": node_text(node.child_by_field_name("destination")),
                    "mask": node_text(node.child_by_field_name("mask")),
                    "interface": node_text(node.child_by_field_name("interface")),
                    "next_hop": node_text(node.child_by_field_name("next_hop")),
                    "distance": node_text(node.child_by_field_name("distance")),
                }
            )

    return result


if __name__ == "__main__":
    cfg_path = Path(sys.argv[1] if len(sys.argv) > 1 else "test/fixtures/nxos_switch.cfg")
    print(json.dumps(parse_cisco_config(cfg_path), indent=2))
