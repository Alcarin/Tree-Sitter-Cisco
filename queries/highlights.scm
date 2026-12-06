; Comments & Banners
(comment) @comment
(banner_delimiter) @punctuation.delimiter
(banner_body) @string

; Strings & Free Text
(quoted_string) @string
(free_text) @string

; Network & Scalar Primitives
(interface_name) @type
(ipv4_address) @constant.numeric
(ipv4_prefix) @constant.numeric
(ipv6_address) @constant.numeric
(ipv6_prefix) @constant.numeric
(mac_address) @constant.numeric
(number) @number

; Modifiers (`no`, `default`)
(modifier) @keyword.modifier

; Keywords
[
  "version"
  "hostname"
  "banner"
  "username"
  "vrf"
  "definition"
  "line"
  "description"
  "exec-timeout"
  "transport"
  "interface"
  "ip"
  "ipv6"
  "address"
  "shutdown"
  "switchport"
  "access-group"
  "channel-group"
  "standby"
  "mtu"
  "bandwidth"
  "speed"
  "duplex"
  "forwarding"
  "router"
  "route"
  "route-map"
  "address-family"
  "neighbor"
  "network"
  "redistribute"
  "remote-as"
  "area"
  "mask"
  "match"
  "set"
  "access-list"
  "standard"
  "extended"
  "remark"
  "sequence"
  "object-group"
  "vlan"
  "name"
  "class-map"
  "policy-map"
  "class"
] @keyword

[
  "permit"
  "deny"
] @keyword.operator

; Structural Command Heads & Names
(hostname_statement
  name: (word) @variable.special)

(interface_block
  name: (word) @type)

(vrf_block
  name: (word) @type)

(access_list_block
  name: (word) @type)

(route_map_block
  name: (word) @type)

(policy_map_block
  name: (word) @type)

(object_group_block
  name: (word) @type)

(command_statement
  name: (word) @function)
