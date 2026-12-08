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
  "privilege"
  "enable"
  "service"
  "feature"
  "clock"
  "errdisable"
  "key"
  "chain"
  "key-string"
  "ssh"
  "http"
  "cef"
  "source-route"
  "telnet"
  "ftp"
  "tftp"
  "radius"
  "dhcp"
  "pool"
  "default-router"
  "dns-server"
  "name-server"
  "domain"
  "domain-name"
  "dns"
  "forward-protocol"
  "unicast-routing"
  "security"
  "boot-start-marker"
  "boot-end-marker"
  "archive"
  "redundancy"
  "control-plane"
  "license"
  "memory"
  "scheduler"
  "configuration"
  "end"
  "secret"
  "password"
  "logging"
  "host"
  "buffered"
  "source-interface"
  "ntp"
  "server"
  "peer"
  "source"
  "snmp-server"
  "community"
  "ro"
  "rw"
  "location"
  "contact"
  "trap-source"
  "secure-server"
  "tls-version"
  "vrf"
  "definition"
  "line"
  "description"
  "exec-timeout"
  "session-timeout"
  "exec"
  "transport"
  "login"
  "access-class"
  "interface"
  "ip"
  "ipv4"
  "ipv6"
  "nameif"
  "security-level"
  "address"
  "shutdown"
  "switchport"
  "mode"
  "access"
  "trunk"
  "voice"
  "allowed"
  "native"
  "add"
  "remove"
  "except"
  "all"
  "none"
  "access-group"
  "traffic-filter"
  "nat"
  "inside"
  "outside"
  "helper-address"
  "ospf"
  "service-policy"
  "redirects"
  "unreachables"
  "proxy-arp"
  "verify"
  "cdp"
  "snooping"
  "arp"
  "inspection"
  "storm-control"
  "virtual-reassembly"
  "nbar"
  "hold-queue"
  "ppp"
  "dialer"
  "dialer-group"
  "encapsulation"
  "channel-group"
  "dialer-list"
  "standby"
  "mtu"
  "bandwidth"
  "speed"
  "duplex"
  "forwarding"
  "router"
  "route"
  "route-map"
  "route-policy"
  "end-policy"
  "prefix-list"
  "seq"
  "ge"
  "le"
  "address-family"
  "neighbor"
  "network"
  "redistribute"
  "passive-interface"
  "router-id"
  "af-interface"
  "topology"
  "service-family"
  "exit-address-family"
  "exit-af-interface"
  "exit-af-topology"
  "exit-service-family"
  "exit-sf-topology"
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
  "any"
  "tcp"
  "udp"
  "icmp"
  "gre"
  "esp"
  "eq"
  "neq"
  "gt"
  "lt"
  "range"
  "object-group"
  "object"
  "parameter-map"
  "log-update"
  "aaa"
  "new-model"
  "authentication"
  "authorization"
  "accounting"
  "group"
  "tacacs"
  "crypto"
  "pki"
  "isakmp"
  "ikev2"
  "ipsec"
  "map"
  "policy"
  "transform-set"
  "encryption"
  "encr"
  "hash"
  "integrity"
  "lifetime"
  "vlan"
  "vpc"
  "spanning-tree"
  "flow"
  "name"
  "class-map"
  "policy-map"
  "class"
  "vstack"
  "radius-server"
  "vrrp"
  "port-security"
  "inspect"
  "enrollment"
  "revocation-check"
  "vpn-tunnel-protocol"
  "default-group-policy"
  "peer-keepalive"
  "mcast-group"
  "ingress-replication"
  "host-reachability"
  "xconnect"
  "p2p"
  "advertise"
  "hidekeys"
  "icmp-echo"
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

(route_policy_block
  name: (word) @type)

(prefix_list_statement
  name: (word) @type)

(policy_map_block
  name: (word) @type)

(object_group_block
  name: (word) @type)

(object_block
  name: (word) @type)

(key_chain_block
  name: (word) @type)

(ip_dhcp_pool_block
  name: (word) @type)

(flow_block
  name: (word) @type)

(tacacs_server_block
  name: (word) @type)

(aaa_statement
  name: (word) @type)

(command_statement
  name: (word) @function)
