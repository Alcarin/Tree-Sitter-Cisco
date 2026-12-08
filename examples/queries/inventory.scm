; ============================================================================
; Inventory & Reverse-Engineering Query
; Extracts hostname, interfaces (IP/VRF/VLAN/switchport/shutdown),
; static routes, BGP neighbors, and declared VLANs.
;
; Usage:
;   npx tree-sitter query examples/queries/inventory.scm test/fixtures/nxos_switch.cfg
; ============================================================================

; Device Identity
(hostname_statement
  name: (_) @device.hostname)

(version_statement
  version: (_) @device.version)

; Interface Declarations & L1/L2/L3 Properties
(interface_block
  name: (_) @interface.name)

(interface_block
  name: (_) @interface.name
  body: (interface_body
    (description_statement
      text: (_) @interface.description)))

(interface_block
  name: (_) @interface.name
  body: (interface_body
    (vrf_forwarding_statement
      vrf: (_) @interface.vrf)))

(interface_block
  name: (_) @interface.name
  body: (interface_body
    (ip_address_statement
      address: (_)? @interface.ipv4
      mask: (_)? @interface.mask)))

(interface_block
  name: (_) @interface.name
  body: (interface_body
    (ipv4_address_statement
      address: (_)? @interface.ipv4
      mask: (_)? @interface.mask)))

(interface_block
  name: (_) @interface.name
  body: (interface_body
    (ipv6_address_statement
      address: (_)? @interface.ipv6)))

(interface_block
  name: (_) @interface.name
  body: (interface_body
    (switchport_statement
      mode: (_)? @interface.switchport_mode
      vlan: (_)? @interface.vlan
      vlans: (vlan_list)? @interface.trunk_vlans)))

(interface_block
  name: (_) @interface.name
  body: (interface_body
    (shutdown_statement) @interface.shutdown))

; VLAN Definitions (single IDs, comma lists, and ranges)
(vlan_block
  id: (vlan_list) @vlan.list)

(vlan_block
  id: (vlan_list) @vlan.list
  body: (vlan_body
    (vlan_name_statement
      name: (_) @vlan.name)))

; Static Routes
(static_route_statement
  vrf: (_)? @route.vrf
  destination: (_) @route.destination
  mask: (_)? @route.mask
  interface: (_)? @route.interface
  next_hop: (_)? @route.next_hop
  distance: (_)? @route.distance)

; BGP / Routing Neighbors
(router_block
  protocol: (_) @router.protocol
  instance: (_)? @router.instance
  body: (router_body
    (neighbor_statement
      peer: (_) @router.neighbor
      remote_as: (_)? @router.remote_as)))
