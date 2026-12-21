export default {
  number: 25,
  slug: 'step25',
  title: 'L2/L3 Control Plane: STP, OSPF, BGP, VRF & ECMP',
  preset: 'osi-encapsulation',
  hasSubnetCalc: false,
  objectives: [
    'Trace STP/RSTP root bridge election, port roles and states, and edge hardening with PortFast and BPDU Guard.',
    'Explain OSPF Area 0 topology, ABR/ASBR LSA roles, and BGP path-attribute ordering (LOCAL_PREF, AS_PATH, MED).',
    'Isolate overlapping tenant routes with VRF-Lite and prevent ECMP 5-tuple hash polarization across spine-leaf fabrics.',
  ],
  slides: [
    {
      id: 's25-1',
      title: 'STP & RSTP: Loop Prevention & Edge Hardening',
      summary: 'Spanning Tree eliminates Layer 2 broadcast storms by blocking redundant switch links into a loop-free tree rooted at the lowest Bridge ID.',
      points: [
        'Root Bridge election: Every switch compares 8-byte Bridge IDs (Priority + System ID Extension/VLAN ID + 48-bit MAC). Lowest priority wins first (default 32768, stepped by 4096); lowest MAC breaks ties.',
        'RSTP (IEEE 802.1w) port roles: Root Port (best path cost toward Root), Designated Port (best forwarding port onto a LAN segment), Alternate Port (backup path to Root), and Backup Port (backup Designated Port).',
        'RSTP port states: Discarding (merges classic 802.1D Disabled, Blocking, and Listening), Learning (populates MAC table without forwarding), and Forwarding — cutting convergence from 30–50 s down to ~1–2 s.',
        'Edge safety guards: PortFast transitions host ports straight to Forwarding; BPDU Guard err-disables an edge port immediately if a rogue switch emits a BPDU; Root Guard blocks downstream ports from usurping Root.',
      ],
      preset: 'osi-encapsulation',
      code: {
        label: 'Inspecting RSTP Root election and port roles (802.1t long path cost)',
        language: 'text',
        snippet: 'show spanning-tree vlan 10',
        output: `VLAN0010  Spanning tree enabled protocol rstp
  Root ID    Priority    4106    (4096 + VLAN 10)
             Address     001a.2b00.0012
             Cost        2000    (10 Gbps link)
             Port        25 (TenGigabitEthernet1/1)
  Bridge ID  Priority    32778   (32768 + VLAN 10)
             Address     001a.2b00.00aa
Interface    Role Sts Cost    Type
------------ ---- --- ------- ----------------------------
Gi0/1        Desg FWD 20000   P2p Edge (PortFast, BpduGuard)
Te1/1        Root FWD 2000    P2p
Te1/2        Altn BLK 2000    P2p`,
      },
      callout: {
        tone: 'warning',
        title: 'Never Leave Root Priority at Default 32768',
        text: 'With default priorities everywhere, an aging access switch carrying the lowest burned-in MAC wins Root Bridge and forces campus-wide traffic across low-capacity edge uplinks. Always pin core switches to priority 4096 and 8192.',
      },
    },
    {
      id: 's25-2',
      title: 'OSPF: Area 0, ABR/ASBR Roles & Dijkstra SPF',
      summary: 'OSPF is a link-state IGP (IP protocol 89) where routers flood topology LSAs per area and compute loop-free shortest paths independently via Dijkstra SPF.',
      points: [
        'Backbone Area 0 rule: Every non-backbone area must attach directly to Area 0 (or use a virtual link) so inter-area traffic follows a deterministic hub-and-spoke hierarchy free of routing loops.',
        'Router roles: Internal Routers keep all interfaces in one area; ABRs (Area Border Routers) straddle Area 0 and another area to summarize and inject Type 3 Summary LSAs; ASBRs redistribute external prefixes (BGP, static) as Type 5 LSAs.',
        'Adjacency & LSDB sync: Neighbors discover each other via multicast Hello packets (224.0.0.5 / 224.0.0.6), synchronize identical Link-State Databases (LSDBs) in FULL state, and recompute shortest-path trees locally.',
        'Cost metric & reference bandwidth: Path cost sums (Reference BW / Interface BW) along egress links; raise default 100 Mbps reference bandwidth (e.g., to 100 Gbps) so 1G, 10G, and 40G links do not all tie at cost 1.',
      ],
      code: {
        label: 'Checking OSPF neighbor adjacencies and SPF routes in FRR',
        language: 'bash',
        snippet: `vtysh -c "show ip ospf neighbor"
vtysh -c "show ip ospf route"`,
        output: `Neighbor ID     Pri State           Dead Time Address         Interface
10.0.0.1          1 Full/DR         36.200s   10.255.0.1      eth0:10.255.0.2
10.0.0.2          1 Full/Backup     37.100s   10.255.0.3      eth1:10.255.0.4

N    10.10.20.0/24     [20] area: 0.0.0.0
                           via 10.255.0.1, eth0
N IA 10.20.0.0/16      [30] area: 0.0.0.0  (Type 3 Summary from ABR)
N E2 198.51.100.0/24   [20] tag: 64500     (Type 5 External from ASBR)`,
      },
    },
    {
      id: 's25-3',
      title: 'BGP Path Attributes: LOCAL_PREF, AS_PATH & MED',
      summary: 'As a policy-driven path-vector protocol over TCP/179, BGP selects one best route using strictly ordered attributes rather than simple hop counts.',
      points: [
        'Best-path hierarchy: After vendor-local Weight, BGP picks Highest LOCAL_PREF, Locally originated, Shortest AS_PATH, Lowest Origin (IGP < EGP < Incomplete), Lowest MED, eBGP over iBGP, then Lowest IGP cost to NEXT_HOP.',
        'LOCAL_PREF (well-known discretionary, default 100): Shared across iBGP peers inside your own AS only; the primary lever to control outbound egress — higher value always wins before AS_PATH is inspected.',
        'AS_PATH (well-known mandatory): Lists traversed AS numbers for loop prevention (drop any prefix containing your own ASN) and coarse hop comparison; operators prepend their own ASN to discourage inbound traffic on backup links.',
        'MED (optional non-transitive, default 0): Multi-Exit Discriminator hints to a single neighboring AS which entry link you prefer when multiple links connect the same pair of ASes (lower value wins).',
      ],
      code: {
        label: 'Comparing two BGP paths for 203.0.113.0/24 in FRR',
        language: 'bash',
        snippet: 'vtysh -c "show ip bgp 203.0.113.0/24"',
        output: `BGP routing table entry for 203.0.113.0/24, version 14
Paths: (2 available, best #2, table default)
  64510
    192.0.2.1 from 192.0.2.1 (192.0.2.1)
      Origin IGP, metric 0, localpref 100, valid, external
  64520 64530 64599
    192.0.2.5 from 192.0.2.5 (192.0.2.5)
      Origin IGP, metric 50, localpref 200, valid, external, best (Local Pref)`,
      },
      callout: {
        tone: 'tip',
        title: 'LOCAL_PREF Beats AS_PATH Every Time',
        text: 'Even though AS 64510 offers a 1-hop AS_PATH and MED 0, Path #2 wins outright because localpref 200 beats 100 earlier in the decision chain. Use the mnemonic WLLA OMNI to check BGP tie-breaks in order.',
      },
    },
    {
      id: 's25-4',
      title: 'VRF-Lite & Multi-Tenant Route Isolation',
      summary: 'Virtual Routing and Forwarding (VRF) instantiates separate Layer 3 routing tables inside one router or Linux kernel so overlapping IP subnets remain isolated.',
      points: [
        'Overlapping space safely: Tenant A and Tenant B can both deploy 10.10.0.0/24 on the same router when each VLAN or subinterface binds to a dedicated VRF with its own RIB, FIB, and neighbor table.',
        'VRF-Lite vs MPLS L3VPN: VRF-Lite stays local to a switch or router (mapping VRFs hop-by-hop across 802.1Q trunks); full MPLS L3VPN carries VRFs across a core using Route Distinguishers (RD) for uniqueness and Route Targets (RT) for import/export.',
        'Linux VRF master devices: In Linux iproute2, a VRF is a virtual L3 master interface tied to a numeric routing table ID; enslaved NICs automatically isolate lookups and sockets bound to that VRF.',
        'Controlled route leaking: Shared services (DNS, NTP, SIEM) require explicit leaked prefixes or a firewall hairpin between VRFs — never rely on implicit defaults when crossing tenant boundaries.',
      ],
      code: {
        label: 'Isolating overlapping 10.10.0.0/24 tenants with Linux VRF-Lite',
        language: 'bash',
        snippet: `ip link add vrf-red type vrf table 100
ip link set vrf-red up
ip link set eth1.10 master vrf-red
ip addr add 10.10.0.1/24 dev eth1.10
ip route show vrf vrf-red`,
        output: `10.10.0.0/24 dev eth1.10 proto kernel scope link src 10.10.0.1`,
      },
      callout: {
        tone: 'info',
        title: 'Always Pass the VRF Context During Triage',
        text: 'Running ip route get 10.10.0.50 without specifying vrf vrf-red queries the global main table and misleads engineers into thinking a healthy tenant subnet is unreachable.',
      },
    },
    {
      id: 's25-5',
      title: 'ECMP 5-Tuple Hashing & Flow Polarization',
      summary: 'Equal-Cost Multi-Path spreads traffic across parallel equal-cost links via per-flow hashing, avoiding packet reordering while demanding distinct hash seeds per hop.',
      points: [
        'Why 5-tuple hashing beats per-packet: ASICs hash (src IP, dst IP, src port, dst port, IP protocol) so every packet of a single TCP or QUIC flow stays on the same path, preventing out-of-order arrivals and spurious 3-DupACK slowdowns.',
        'Hash polarization failure: If Leaf and Spine switches share the exact same hash polynomial and seed, every flow routed onto link 1 at hop 1 hashes identically onto the same subset of uplinks at hop 2, leaving sibling links underutilized.',
        'Eliminating polarization: Configure unique per-switch hash seeds (salts) or shift hash bit masks at each fabric tier, and use resilient (consistent) hashing so a single link failure only remaps flows owned by that link.',
        'Elephant flow skew: Because ECMP hashes flows rather than bytes, one sustained 10 Gbps backup stream pins to a single uplink and can congest it even while neighboring ECMP members sit nearly idle.',
      ],
      callout: {
        tone: 'warning',
        title: 'Never Blindly Enable Per-Packet ECMP for TCP',
        text: 'Spraying packets of one TCP connection across links with slightly different latencies delivers segments out of order, convincing the sender packets were lost and slashing effective throughput.',
      },
    },
  ],
  quiz: [
    {
      id: 'q25-1',
      question: 'Three switches run RSTP on VLAN 10: Switch A (Priority 32768, MAC 00:00:00:00:00:01), Switch B (Priority 8192, MAC 00:00:00:00:00:ff), and Switch C (Priority 8192, MAC 00:00:00:00:00:22). Which switch becomes Root Bridge?',
      options: [
        'Switch A because it has the lowest MAC address overall',
        'Switch B because it has the highest MAC address for stability',
        'Switch C because priority 8192 beats 32768, and its lower MAC breaks the tie with Switch B',
        'All three share Root Bridge status using ECMP',
      ],
      correctIndex: 2,
      explanation: 'Bridge ID compares Priority first (8192 < 32768), then uses the lowest 48-bit MAC address as the tie-breaker — making Switch C (00:00:00:00:00:22) the Root Bridge.',
    },
    {
      id: 'q25-2',
      question: 'A user accidentally plugs an unmanaged switch into a cubicle Ethernet jack configured with PortFast and BPDU Guard. What happens immediately?',
      options: [
        'The switch err-disables the port to stop unauthorized BPDUs from altering the spanning tree',
        'The unmanaged switch becomes the campus Root Bridge',
        'The port converts into an OSPF Area 0 trunk automatically',
        'BGP withdraws all default routes from the edge router',
      ],
      correctIndex: 0,
      explanation: 'BPDU Guard protects edge access ports: receiving any BPDU places the port into err-disable state so a rogue switch cannot cause loops or hijack Root Bridge election.',
    },
    {
      id: 'q25-3',
      question: 'In a multi-area OSPF design, which router role connects a non-backbone area to Area 0 and generates Type 3 Summary LSAs?',
      options: [
        'Autonomous System Boundary Router (ASBR)',
        'Designated Switch (DS)',
        'Route Reflector (RR)',
        'Area Border Router (ABR)',
      ],
      correctIndex: 3,
      explanation: 'An ABR sits on the boundary between Area 0 and another area, maintaining an LSDB for each attached area and advertising inter-area prefixes as Type 3 Summary LSAs.',
    },
    {
      id: 'q25-4',
      question: 'An edge router receives 203.0.113.0/24 via two eBGP peers: Path 1 has LOCAL_PREF 100 and AS_PATH "64510" (MED 0); Path 2 has LOCAL_PREF 200 and AS_PATH "64520 64530 64599" (MED 50). Which path does BGP install?',
      options: [
        'Path 1 because its AS_PATH has only 1 AS hop',
        'Path 2 because higher LOCAL_PREF (200 vs 100) is evaluated before AS_PATH and MED',
        'Path 1 because lower MED (0 vs 50) always overrides LOCAL_PREF',
        'Neither — BGP drops both paths as an AS_PATH loop',
      ],
      correctIndex: 1,
      explanation: 'In BGP best-path selection, highest LOCAL_PREF is evaluated early — before AS_PATH length, Origin, and MED — so Path 2 wins unconditionally.',
    },
    {
      id: 'q25-5',
      question: 'Why do enterprise and cloud routers use VRF-Lite when attaching two customer LANs that both use 10.10.0.0/24?',
      options: [
        'VRF-Lite creates isolated L3 routing and forwarding tables per tenant so identical prefixes never collide',
        'VRF-Lite encrypts Ethernet frames using ML-KEM-768',
        'VRF-Lite replaces ARP with DNSSEC lookups inside the switch ASIC',
        'VRF-Lite merges both customers into a single flat VLAN broadcast domain',
      ],
      correctIndex: 0,
      explanation: 'VRF-Lite separates RIB/FIB instances per tenant on a single physical device, allowing overlapping RFC 1918 address plans to coexist without leaking traffic between tenants.',
    },
    {
      id: 'q25-6',
      question: 'A 4-spine, 8-leaf Clos fabric exhibits heavily unbalanced utilization where Spine 1 saturates while Spines 2–4 stay nearly empty despite hundreds of unique TCP flows. What is the likeliest cause?',
      options: [
        'BPDU Guard blocked three of the four spine switches',
        'OSPF MED values forced all traffic through Spine 1',
        'ECMP hash polarization caused by identical hash functions and seeds across Leaf and Spine tiers',
        'TCP SACK disabled 5-tuple hashing on Linux clients',
      ],
      correctIndex: 2,
      explanation: 'When consecutive switch hops reuse the exact same hash algorithm and seed on the same 5-tuple, flows collapse onto a narrow subset of downstream links; unique per-switch hash seeds restore balance.',
    },
  ],
  challenge: {
    id: 'ch25',
    title: 'Campus & Edge Control Plane Triage',
    scenario: 'Audit the captured STP, OSPF, BGP, and ECMP state bundle below to determine the Root Bridge winner, edge safety feature, OSPF router role, winning BGP neighbor AS, and ECMP defect name.',
    artifactLabel: 'control-plane-audit.log',
    artifact: `[1] RSTP VLAN 20 Candidates (default priority 32768 overridden on SW-B/C)
    SW-A  Priority: 32768   MAC: 00:1a:2b:00:00:01
    SW-B  Priority:  4096   MAC: 00:1a:2b:00:00:99
    SW-C  Priority:  4096   MAC: 00:1a:2b:00:00:12

[2] Access Port Gi0/14 (PortFast enabled) received an unexpected BPDU
    -> Name the STP protection feature that err-disables Gi0/14 immediately

[3] OSPF Topology
    Router R4 has eth0 in Area 0 and eth1 in Area 10 (injects Type 3 Summary LSAs)
    -> Name R4's OSPF router role (3-letter acronym)

[4] BGP Table for 203.0.113.0/24 (both eBGP, equal Weight, Origin IGP)
    Path A: neighbor AS 64510 | LOCAL_PREF 100 | AS_PATH "64510"             | MED 0
    Path B: neighbor AS 64520 | LOCAL_PREF 200 | AS_PATH "64520 64530 64599" | MED 50

[5] Spine-Leaf Clos ECMP Telemetry
    All tiers use identical hash polynomial + seed 0x0000
    -> Flows entering Spine 1 collapse onto only 1 of 4 egress uplinks`,
    hint: 'Lowest Bridge ID = lowest priority then lowest MAC; BPDU Guard err-disables PortFast ports; Area 0 boundary router = ABR; LOCAL_PREF wins before AS_PATH; identical hash seeds across hops cause hash polarization.',
    fields: [
      {
        id: 'f1',
        label: '[STP] Switch that wins Root Bridge on VLAN 20',
        placeholder: 'e.g. SW-A',
        match: ['sw-c', 'swc'],
      },
      {
        id: 'f2',
        label: '[STP] Feature that err-disables a PortFast port on BPDU receipt',
        placeholder: 'e.g. BPDU Guard',
        match: ['bpdu guard', 'bpduguard', 'bpdu-guard'],
      },
      {
        id: 'f3',
        label: '[OSPF] Three-letter router role for R4 (Area 0 <-> Area 10)',
        placeholder: 'e.g. ASBR',
        match: ['abr', 'area border router'],
      },
      {
        id: 'f4',
        label: '[BGP] Winning neighbor AS for 203.0.113.0/24',
        placeholder: 'e.g. 64510',
        match: ['64520', 'as64520', 'as 64520'],
      },
      {
        id: 'f5',
        label: '[ECMP] Defect where identical hash seeds collapse flows onto a subset of links',
        placeholder: 'e.g. hash polarization',
        match: ['polarization', 'hash polarization', 'ecmp polarization', 'ecmp hash polarization'],
      },
    ],
  },
};
