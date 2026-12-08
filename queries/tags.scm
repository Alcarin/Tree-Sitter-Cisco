; Symbol definitions for IDE Outline, Go-to-Symbol, and Code Navigation

(interface_block
  name: (_) @name) @definition.interface

(vrf_block
  name: (_) @name) @definition.module

(router_block
  protocol: (_) @name) @definition.class

(access_list_block
  name: (_) @name) @definition.constant

(prefix_list_statement
  name: (_) @name) @definition.constant

(route_map_block
  name: (_) @name) @definition.function

(route_policy_block
  name: (_) @name) @definition.function

(policy_map_block
  name: (_) @name) @definition.function

(object_group_block
  name: (_) @name) @definition.type

(object_block
  name: (_) @name) @definition.type

(vlan_block
  id: (_) @name) @definition.constant

(vpc_domain_block
  id: (_) @name) @definition.module

(tacacs_server_block
  name: (_) @name) @definition.constant

(key_chain_block
  name: (_) @name) @definition.constant

(ip_dhcp_pool_block
  name: (_) @name) @definition.constant
