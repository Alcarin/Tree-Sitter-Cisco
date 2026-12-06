(interface_block
  name: (_) @interface
  body: (interface_body
    [
      (ip_address_statement
        modifier: (_)? @modifier
        address: (_)? @ipv4
        mask: (_)? @mask
        mode: (_)? @mode)
      (ipv6_address_statement
        modifier: (_)? @modifier
        address: (_)? @ipv6
        mode: (_)? @ipv6_mode)
    ]))