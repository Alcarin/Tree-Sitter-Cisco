/**
 * @file Routing configuration semantic rules
 *       (router BGP/OSPF/EIGRP/ISIS/RIP, address-family, neighbor, network,
 *        redistribute, static routes, route-map).
 */

const { kw } = require('./primitives');

kw('router');
kw('route');
kw('route-map');
kw('route-policy');
kw('end-policy');
kw('prefix-set');
kw('community-set');
kw('extcommunity-set');
kw('as-path-set');
kw('rd-set');
kw('end-set');
kw('if');
kw('elseif');
kw('else');
kw('endif');
kw('pass');
kw('drop');
kw('done');
kw('apply');
kw('delete');
kw('prepend');
kw('cost');
kw('passive');
kw('use');
kw('ssm');
kw('mpls');
kw('l2vpn');
kw('multicast-routing');
kw('retain');
kw('inherit');
kw('max-metric');
kw('autonomous-system');
kw('allowas-in');
kw('default-originate');
kw('message-digest-key');
kw('next-hop-self');
kw('summary-address');
kw('net');
kw('is-type');
kw('metric-style');
kw('prefix-list');
kw('seq');
kw('ge');
kw('le');
kw('address-family');
kw('neighbor');
kw('network');
kw('redistribute');
kw('passive-interface');
kw('router-id');
kw('af-interface');
kw('topology');
kw('service-family');
kw('exit-address-family');
kw('exit-af-interface');
kw('exit-af-topology');
kw('exit-service-family');
kw('exit-sf-topology');
kw('exit-peer-session');
kw('exit-peer-policy');
kw('remote-as');
kw('update-source');
kw('send-community');
kw('timers');
kw('bgp');
kw('eigrp');
kw('aggregate-address');
kw('distribute-list');
kw('auto-cost');
kw('maximum-paths');
kw('distance');
kw('default-information');
kw('default-metric');
kw('template');
kw('neighbor-group');
kw('community-list');
kw('bgp-community');
kw('continue');
kw('area');
kw('mask');
kw('match');
kw('set');
kw('advertise');
kw('xconnect');
kw('p2p');
kw('local-preference');
kw('next-hop');

module.exports = {
  // Unified router block for BGP, OSPF, EIGRP, IS-IS, RIP across IOS/XE/XR/NX-OS
  router_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_router,
    field('protocol', $._any_word),
    optional(seq(
      field('instance', choice($.number, $._any_word)),
      optional($._options)
    )),
    $._newline,
    optional(field('body', $.router_body))
  ),

  router_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.address_family_block,
      $.af_interface_block,
      $.topology_block,
      $.service_family_block,
      $.router_vrf_block,
      $.router_template_block,
      $.router_neighbor_group_block,
      $.router_interface_block,
      $.hsrp_block,
      $.xr_static_route_statement,
      $.router_exit_statement,
      $.neighbor_statement,
      $.network_statement,
      $.redistribute_statement,
      $.passive_interface_statement,
      $.router_id_statement,
      $.bgp_statement,
      $.eigrp_statement,
      $.aggregate_address_statement,
      $.area_statement,
      $.distribute_list_statement,
      $.auto_cost_statement,
      $.maximum_paths_statement,
      $.distance_statement,
      $.default_information_statement,
      $.default_metric_statement,
      $.remote_as_statement,
      $.update_source_statement,
      $.send_community_statement,
      $.timers_statement,
      $.rd_statement,
      $.cost_statement,
      $.passive_statement,
      $.router_route_policy_statement,
      $.use_statement,
      $.ssm_statement,
      $.retain_statement,
      $.inherit_statement,
      $.max_metric_statement,
      $.shutdown_statement,
      $.autonomous_system_statement,
      $.bfd_statement,
      $.allowas_in_statement,
      $.default_originate_statement,
      $.router_auth_statement,
      $.message_digest_key_statement,
      $.next_hop_self_statement,
      $.router_route_map_statement,
      $.summary_address_statement,
      $.isis_net_statement,
      $.isis_type_statement,
      $.metric_style_statement,
      $.advertise_statement,
      $.xconnect_group_block,
      $.l2vpn_p2p_block,
      $.description_statement,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  address_family_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_address_family,
    field('family', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  // EIGRP Named Mode: `af-interface default|<interface>`
  af_interface_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_af_interface,
    field('interface', choice($.interface_name, $._any_word)),
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  // EIGRP Named Mode: `topology base|<name>`
  topology_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_topology,
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  // EIGRP Named Mode: `service-family ipv4|ipv6 ...`
  service_family_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_service_family,
    field('family', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  router_exit_statement: $ => seq(
    choice(
      $._kw_exit_address_family,
      $._kw_exit_af_interface,
      $._kw_exit_af_topology,
      $._kw_exit_service_family,
      $._kw_exit_sf_topology,
      $._kw_exit_peer_session,
      $._kw_exit_peer_policy
    ),
    $._newline
  ),

  // NX-OS & IOS-XR: `vrf <NAME>` inside router bgp/ospf/eigrp
  router_vrf_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_vrf,
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  // IOS `template peer-session|peer-policy <NAME>` & NX-OS `template peer <NAME>`
  router_template_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_template,
    field('kind', $._any_word),
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  // IOS-XR: `neighbor-group <NAME>`
  router_neighbor_group_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_neighbor_group,
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  // IOS-XR OSPF/IS-IS/HSRP: `interface <NAME>` inside router_body / area_statement
  router_interface_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_interface,
    field('interface', choice($.interface_name, $._any_word)),
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  cost_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_cost,
    field('cost', choice($.number, $._any_word)),
    optional($._options),
    $._newline
  ),

  passive_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_passive,
    optional($._options),
    $._newline
  ),

  router_route_policy_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_route_policy,
    field('name', $._any_word),
    optional($._options),
    $._newline
  ),

  use_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_use,
    field('kind', $._any_word),
    field('name', $._any_word),
    optional($._options),
    $._newline
  ),

  ssm_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ssm,
    optional($._options),
    $._newline
  ),

  retain_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_retain,
    optional($._options),
    $._newline
  ),

  inherit_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_inherit,
    optional($._options),
    $._newline
  ),

  max_metric_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_max_metric,
    optional($._options),
    $._newline
  ),

  autonomous_system_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_autonomous_system,
    field('asn', choice($.number, $._any_word)),
    $._newline
  ),

  allowas_in_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_allowas_in,
    optional($._options),
    $._newline
  ),

  default_originate_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_default_originate,
    optional($._options),
    $._newline
  ),

  router_auth_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_authentication,
    optional($._options),
    $._newline
  ),

  message_digest_key_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_message_digest_key,
    optional($._options),
    $._newline
  ),

  next_hop_self_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_next_hop_self,
    optional($._options),
    $._newline
  ),

  router_route_map_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_route_map,
    field('name', $._any_word),
    optional($._options),
    $._newline
  ),

  summary_address_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_summary_address,
    optional($._options),
    $._newline
  ),

  isis_net_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_net,
    field('net', $._any_word),
    $._newline
  ),

  isis_type_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_is_type,
    field('level', $._any_word),
    $._newline
  ),

  metric_style_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_metric_style,
    optional($._options),
    $._newline
  ),

  advertise_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_advertise,
    optional($._options),
    $._newline
  ),

  neighbor_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_neighbor,
    field('peer', choice($.ipv4_address, $.ipv6_address, $.word)),
    optional(choice(
      seq($._kw_remote_as, field('remote_as', choice($.number, $.word)), optional($._options)),
      seq($._kw_update_source, field('interface', choice($.interface_name, $.word)), optional($._options)),
      seq($._kw_route_map, field('route_map', $.word), optional(seq(field('direction', $.word), optional($._options)))),
      seq($._kw_prefix_list, field('prefix_list', $.word), optional(seq(field('direction', $.word), optional($._options)))),
      seq($._kw_password, optional($._credential_tail)),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline,
    optional(field('body', $.router_body))
  ),

  network_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_network,
    field('prefix', choice($.ipv4_prefix, $.ipv4_address, $.ipv6_prefix, $.ipv6_address, $.word)),
    optional(choice(
      seq($._kw_mask, field('mask', $.ipv4_address), optional($._options)),
      seq(
        field('wildcard', $.ipv4_address),
        optional(choice(
          seq($._kw_area, field('area', choice($.number, $.ipv4_address)), optional($._options)),
          seq(field('option', $._argument), optional($._options))
        ))
      ),
      seq(field('option', $._non_ipv4_arg), optional($._options))
    )),
    $._newline
  ),

  redistribute_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_redistribute,
    field('protocol', $._any_word),
    optional($._options),
    $._newline
  ),

  passive_interface_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_passive_interface,
    optional(field('interface', choice($.interface_name, $._any_word))),
    $._newline
  ),

  router_id_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_router_id,
    optional(field('id', choice($.ipv4_address, $._any_word))),
    $._newline
  ),

  bgp_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_bgp,
    field('option', $._argument),
    optional($._options),
    $._newline
  ),

  eigrp_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_eigrp,
    field('option', $._argument),
    optional($._options),
    $._newline
  ),

  aggregate_address_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_aggregate_address,
    field('prefix', choice($.ipv4_prefix, $.ipv6_prefix, $.ipv4_address, $.ipv6_address, $._any_word)),
    optional($._options),
    $._newline
  ),

  area_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_area,
    field('area', choice($.number, $.ipv4_address, $._any_word)),
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  distribute_list_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_distribute_list,
    optional($._options),
    $._newline
  ),

  auto_cost_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_auto_cost,
    optional($._options),
    $._newline
  ),

  maximum_paths_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_maximum_paths,
    optional($._options),
    $._newline
  ),

  distance_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_distance,
    optional($._options),
    $._newline
  ),

  default_information_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_default_information,
    optional($._options),
    $._newline
  ),

  default_metric_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_default_metric,
    optional($._options),
    $._newline
  ),

  remote_as_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_remote_as,
    field('asn', choice($.number, $._any_word)),
    optional($._options),
    $._newline
  ),

  update_source_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_update_source,
    field('interface', choice($.interface_name, $._any_word)),
    $._newline
  ),

  send_community_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_send_community,
    optional($._options),
    $._newline
  ),

  timers_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_timers,
    optional($._options),
    $._newline
  ),

  // Top-level `ip community-list ...` (IOS/NX-OS) and `community-list ...` (ASA)
  community_list_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    optional($._kw_ip),
    $._kw_community_list,
    optional($._options),
    $._newline
  ),

  // Top-level `ip bgp-community new-format`
  ip_bgp_community_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_ip,
    $._kw_bgp_community,
    optional($._options),
    $._newline
  ),

  // `ip|ipv6 prefix-list <NAME> ...` and ASA `prefix-list <NAME> ...`
  prefix_list_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    optional(field('family', alias(seq(choice($._kw_ip, $._kw_ipv6)), $.address_family))),
    $._kw_prefix_list,
    field('name', $.word),
    optional(choice(
      seq($._kw_description, optional(field('text', $.free_text))),
      seq(
        optional(seq($._kw_seq, field('sequence', $.number))),
        field('action', $.acl_action),
        field('prefix', choice($.ipv4_prefix, $.ipv6_prefix, $.word)),
        optional(choice(
          seq(
            $._kw_ge, field('ge', $.number),
            optional(choice(
              seq($._kw_le, field('le', $.number), optional($._options)),
              seq(field('option', $._argument), optional($._options))
            ))
          ),
          seq($._kw_le, field('le', $.number), optional($._options)),
          seq(field('option', $._argument), optional($._options))
        ))
      ),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline
  ),

  _arg_route_after_if_other: $ => choice(
    $.ipv4_prefix, $.ipv6_prefix, $.mac_address,
    $.interface_name, $.quoted_string, $.word
  ),
  _arg_route_other: $ => choice(
    $.ipv4_prefix, $.ipv6_prefix, $.mac_address,
    $.quoted_string, $.number, $.word
  ),

  _route_distance_tail: $ => choice(
    seq(field('distance', $.number), optional($._options)),
    seq(field('option', $._arg_no_number), optional($._options))
  ),

  _route_nexthop_tail: $ => choice(
    seq(
      field('interface', $.interface_name),
      optional(choice(
        seq(field('next_hop', choice($.ipv4_address, $.ipv6_address)), optional($._route_distance_tail)),
        seq(field('distance', $.number), optional($._options)),
        seq(field('option', $._arg_route_after_if_other), optional($._options))
      ))
    ),
    seq(
      field('next_hop', choice($.ipv4_address, $.ipv6_address)),
      optional($._route_distance_tail)
    ),
    seq(
      field('option', $._arg_route_other),
      optional($._options)
    )
  ),

  // ASA static route: `route <nameif> <dest> <mask> <next_hop> [metric] [opts...]`
  asa_route_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_route,
    field('interface', $._any_word),
    field('destination', choice($.ipv4_address, $.ipv4_prefix, $.ipv6_prefix, $._any_word)),
    optional($._options),
    $._newline
  ),

  // IOS-XR `router static` -> `address-family ipv4|ipv6 unicast`: `0.0.0.0/0 10.254.0.2`
  xr_static_route_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    field('destination', choice($.ipv4_prefix, $.ipv6_prefix)),
    optional($._route_nexthop_tail),
    $._newline,
    optional(field('body', $.block))
  ),

  // Static routes: `ip route [vrf NAME] <dest> [<mask>] <if|next_hop> [distance] [opts...]`
  //                `ipv6 route [vrf NAME] <prefix> <if|next_hop> [distance] [opts...]`
  static_route_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    choice(
      seq(
        field('family', alias(seq($._kw_ip), $.address_family)),
        $._kw_route,
        choice(
          seq(
            $._kw_vrf,
            field('vrf', $._any_word),
            choice(
              seq(field('destination', $.ipv4_address), field('mask', $.ipv4_address)),
              field('destination', choice($.ipv4_prefix, $._any_word))
            )
          ),
          seq(field('destination', $.ipv4_address), field('mask', $.ipv4_address)),
          field('destination', choice($.ipv4_prefix, $.word))
        )
      ),
      seq(
        field('family', alias(seq($._kw_ipv6), $.address_family)),
        $._kw_route,
        choice(
          seq(
            $._kw_vrf,
            field('vrf', $.word),
            field('destination', choice($.ipv6_prefix, $.ipv6_address, $.word))
          ),
          field('destination', choice($.ipv6_prefix, $.ipv6_address, $.word))
        )
      )
    ),
    optional($._route_nexthop_tail),
    $._newline
  ),

  // `route-map <NAME> [permit|deny] [seq]`
  route_map_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_route_map,
    field('name', $._any_word),
    optional(field('action', $.acl_action)),
    optional(field('sequence', $.number)),
    $._newline,
    optional(field('body', $.route_map_body))
  ),

  // IOS-XR: `route-policy <NAME>` ... `end-policy`
  route_policy_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_route_policy,
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.route_policy_body)),
    optional(seq($._kw_end_policy, $._newline))
  ),

  route_policy_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.rpl_if_statement,
      $.rpl_else_statement,
      $.rpl_endif_statement,
      $.rpl_action_statement,
      $.set_statement,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  rpl_condition_kind: $ => choice($._kw_if, $._kw_elseif),

  rpl_action: $ => choice(
    $._kw_pass, $._kw_drop, $._kw_done, $._kw_apply, $._kw_delete, $._kw_prepend
  ),

  rpl_set_kind: $ => choice(
    $._kw_prefix_set,
    $._kw_community_set,
    $._kw_extcommunity_set,
    $._kw_as_path_set,
    $._kw_rd_set
  ),

  rpl_if_statement: $ => seq(
    field('kind', $.rpl_condition_kind),
    optional($._options),
    $._newline,
    optional(field('body', $.route_policy_body))
  ),

  rpl_else_statement: $ => seq(
    $._kw_else,
    $._newline,
    optional(field('body', $.route_policy_body))
  ),

  rpl_endif_statement: $ => seq(
    $._kw_endif,
    $._newline
  ),

  rpl_action_statement: $ => seq(
    field('action', $.rpl_action),
    optional($._options),
    $._newline
  ),

  // IOS-XR RPL sets: `prefix-set`, `community-set`, `extcommunity-set`, `as-path-set`, `rd-set` ... `end-set`
  rpl_set_block: $ => seq(
    optional(field('modifier', $.modifier)),
    field('kind', $.rpl_set_kind),
    optional($._options),
    $._newline,
    optional(field('body', $.rpl_set_body)),
    optional(seq($._kw_end_set, $._newline))
  ),

  rpl_set_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.rpl_set_entry,
      $._newline
    )),
    $._dedent
  ),

  rpl_set_entry: $ => seq(
    field('value', $._argument),
    optional($._options),
    $._newline
  ),

  // Service Provider / MPLS / L2VPN / Multicast blocks
  mpls_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_mpls,
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  l2vpn_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_l2vpn,
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  xconnect_group_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_xconnect,
    optional(choice(
      seq($._kw_group, field('name', $.word), optional($._options)),
      seq(field('option', $._argument), optional($._options))
    )),
    $._newline,
    optional(field('body', $.router_body))
  ),

  l2vpn_p2p_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_p2p,
    field('name', $._any_word),
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  multicast_routing_block: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_multicast_routing,
    optional($._options),
    $._newline,
    optional(field('body', $.router_body))
  ),

  route_map_body: $ => seq(
    $._indent,
    repeat1(choice(
      $.comment,
      $.description_statement,
      $.match_statement,
      $.set_statement,
      $.continue_statement,
      alias($._block_command, $.command_statement),
      $._newline
    )),
    $._dedent
  ),

  continue_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_continue,
    optional(field('sequence', $.number)),
    $._newline
  ),

  match_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_match,
    optional(choice(
      seq(
        $._kw_ip,
        choice(
          seq(
            $._kw_address,
            choice(
              seq($._kw_prefix_list, field('prefix_list', $.word), optional($._options)),
              seq(field('acl', $._argument), optional($._options))
            )
          ),
          seq(field('argument', $._argument), optional($._arguments))
        )
      ),
      seq($._kw_community, field('community', $.word), optional($._options)),
      seq($._kw_as_path, field('as_path', choice($.number, $.word)), optional($._options)),
      seq(field('argument', $._argument), optional($._arguments))
    )),
    $._newline
  ),

  set_statement: $ => seq(
    optional(field('modifier', $.modifier)),
    $._kw_set,
    optional(choice(
      seq(
        $._kw_ip,
        choice(
          seq($._kw_next_hop, field('next_hop', choice($.ipv4_address, $.word)), optional($._options)),
          seq(field('argument', $._argument), optional($._arguments))
        )
      ),
      seq($._kw_next_hop, field('next_hop', choice($.ipv4_address, $.ipv6_address, $.word)), optional($._options)),
      seq($._kw_local_preference, field('local_preference', $.number), optional($._options)),
      seq($._kw_community, field('community', $._argument), optional($._options)),
      seq(field('argument', $._argument), optional($._arguments))
    )),
    $._newline
  ),
};
