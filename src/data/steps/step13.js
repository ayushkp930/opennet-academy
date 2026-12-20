export default {
  number: 13,
  slug: 'step13',
  title: 'Cloud VPCs & AI Data Center Fabrics',
  preset: 'nat-translation',
  hasSubnetCalc: false,
  objectives: [
    'Design multi-VPC cloud connectivity with Transit Gateways, PrivateLink, and non-overlapping CIDR plans.',
    'Architect non-blocking Spine-Leaf Clos fabrics running open NOS platforms such as SONiC.',
    'Engineer lossless RoCEv2 RDMA fabrics using PFC, ECN, and DCQCN for distributed GPU training.',
  ],
  slides: [
    {
      id: 's13-1',
      title: 'Cloud VPCs, Subnets & NAT',
      summary: 'A VPC carves an isolated L3 virtual network out of cloud infrastructure with explicit route tables, gateways, and stateful or stateless packet filters.',
      points: [
        'CIDR planning: allocate non-overlapping private RFC 1918 blocks per VPC and region because overlaps break peering and hub routing later.',
        'Public vs private subnets: a subnet is public only when its route table points 0.0.0.0/0 to an Internet Gateway; private subnets route outbound traffic via a NAT Gateway.',
        'NAT Gateway mechanics: performs outbound-only SNAT using ephemeral ports so private workloads pull patches without exposing unsolicited inbound reachability.',
        'Security Groups vs NACLs: Security Groups are stateful instance-level allow-only rules; Network ACLs are stateless subnet-level allow/deny rules evaluated in ascending rule number order.',
      ],
      preset: 'nat-translation',
      code: {
        label: 'Private Subnet Route Table (JSON)',
        language: 'json',
        snippet: `{
  "Subnet": "10.40.2.0/24",
  "Routes": [
    { "DestinationCidrBlock": "10.40.0.0/16", "Target": "local" },
    { "DestinationCidrBlock": "0.0.0.0/0", "Target": "nat-0a1b2c3d4e5f" },
    { "PrefixListId": "pl-63a5400a", "Target": "vpce-0987654321" }
  ]
}`,
        output: 'Local VPC traffic stays direct; S3 uses the Gateway Endpoint; internet egress uses NAT.',
      },
      callout: {
        tone: 'warning',
        title: 'Avoid Overlapping CIDRs Early',
        text: 'Default 172.31.0.0/16 or 10.0.0.0/16 VPCs collide the moment you merge accounts, add a partner, or connect on-premises offices over VPN/Direct Connect.',
      },
    },
    {
      id: 's13-2',
      title: 'VPC Peering, Transit Gateway & PrivateLink',
      summary: 'Transit Gateways replace non-transitive peering meshes at scale, while PrivateLink keeps service traffic entirely on the cloud backbone.',
      points: [
        'VPC Peering is non-transitive: connecting A-B and B-C does not let A reach C, so full-mesh peering needs N*(N-1)/2 links as accounts grow.',
        'Transit Gateway (TGW): acts as a regional L3 virtual router hub with isolated route tables (prod, dev, egress) attaching hundreds of VPCs, VPNs, and Direct Connect links.',
        'PrivateLink (Interface Endpoints): projects a SaaS or internal NLB-backed service as a private ENI inside your VPC with unidirectional initiation and zero NAT Gateway hairpinning.',
        'Cloud MTU and ECMP: intra-VPC paths often support jumbo frames (8500 to 9001 bytes), while VPN overlays drop to ~1400 bytes unless TCP MSS clamping or jumbo Direct Connect is used.',
      ],
      code: {
        label: 'Inspecting Hub-and-Spoke TGW Routes',
        language: 'bash',
        snippet: `aws ec2 search-transit-gateway-routes \\
  --transit-gateway-route-table-id tgw-rtb-0f1e2d \\
  --filters "Name=state,Values=active"`,
        output: `10.40.0.0/16  -> tgw-attach-prod-app   (propagated)
10.50.0.0/16  -> tgw-attach-prod-data  (propagated)
0.0.0.0/0     -> tgw-attach-egress-fw  (static)`,
      },
    },
    {
      id: 's13-3',
      title: 'Spine-Leaf Clos & EVPN-VXLAN Fabrics',
      summary: 'Two-tier Spine-Leaf Clos fabrics replace STP-blocked trees with ECMP-balanced east-west paths and overlay tunnels decoupling tenants from cabling.',
      points: [
        'Predictable Clos latency: every leaf connects to every spine (zero leaf-to-leaf or spine-to-spine links), giving server-to-server traffic a consistent 3-switch path (ingress leaf, one spine, egress leaf).',
        'eBGP unnumbered underlay: uses IPv6 link-local neighbor discovery (RFC 5549/8950) on point-to-point links to advertise IPv4/IPv6 loopbacks without wasting /30 or /31 subnets.',
        'VXLAN overlay (UDP 4789): encapsulates tenant L2 frames in a 24-bit VNI (~16.7 million segments) with MP-BGP EVPN distributing MAC/IP reachability without flood-and-learn storms.',
        'Encapsulation overhead: inner Ethernet (14 B) + VXLAN (8 B) + outer UDP (8 B) + outer IPv4 (20 B) adds 50 bytes, requiring at least a 1550-byte IP underlay MTU for 1500-byte tenant IP payloads (9000+ jumbo recommended).',
      ],
      code: {
        label: 'EVPN Control-Plane Check (FRR / SONiC)',
        language: 'bash',
        snippet: `vtysh -c "show bgp l2vpn evpn summary"`,
        output: `Neighbor      V    AS  State/PfxRcd
fe80::202:ff  4 65100           412  (spine-01)
fe80::203:ff  4 65100           412  (spine-02)
fe80::204:ff  4 65100           412  (spine-03)`,
      },
    },
    {
      id: 's13-4',
      title: 'Open Networking & SONiC NOS',
      summary: 'SONiC decouples a containerized Linux Network OS from merchant switch silicon through the Switch Abstraction Interface (SAI).',
      points: [
        'Disaggregated switches: cloud operators pair high-radix white-box ASICs (Broadcom Tomahawk, Cisco Silicon One, Marvell Teralynx) with open software instead of monolithic chassis.',
        'Microservice architecture: SONiC runs routing (bgp), link aggregation (teamd), forwarding state (swss), and ASIC sync (syncd) in isolated Docker containers.',
        'Redis state pipeline: CONFIG_DB stores operator intent, APPL_DB holds validated state, and STATE_DB reports live operational status for deterministic telemetry and automation.',
        'SAI & warm reboot: SAI presents a vendor-neutral C API to each ASIC SDK, enabling warm-reboot upgrades that restart control-plane containers while the ASIC keeps forwarding packets.',
      ],
      code: {
        label: 'Checking SONiC Containers & Link State',
        language: 'bash',
        snippet: `docker ps --format "table {{.Names}}\\t{{.Status}}" && show interfaces status | head -n 4`,
        output: `NAMES    STATUS
bgp      Up 14 days
swss     Up 14 days
syncd    Up 14 days
database Up 14 days
Interface   Lanes  Speed   MTU  Oper  Admin
Ethernet0   0-7    400G   9100  up    up`,
      },
    },
    {
      id: 's13-5',
      title: 'Lossless AI Fabrics: RoCEv2, PFC, ECN & DCQCN',
      summary: 'Distributed GPU training relies on lossless RoCEv2 RDMA over Ethernet, pairing PFC backpressure with earlier ECN/DCQCN rate control to prevent packet drops and pause storms.',
      points: [
        'Why GPU fabrics differ: synchronized AllReduce collectives create massive bursty elephant flows and incast spikes where TCP kernel copies and tail drops crater GPU utilization.',
        'RoCEv2 (UDP 4791): encapsulates InfiniBand RDMA transport inside routable L3 IPv4/IPv6 + UDP packets so NICs DMA tensors straight into GPU HBM (GPUDirect RDMA), bypassing host CPUs.',
        'PFC (IEEE 802.1Qbb): pauses a single lossless priority queue (commonly Traffic Class 3) hop-by-hop when ingress buffers hit the XOFF threshold, avoiding drops without stalling unrelated classes.',
        'ECN & DCQCN coordination: switches set IP ECN bits to 11 (CE) before XOFF triggers; receivers echo Congestion Notification Packets (CNPs) so senders throttle smoothly without triggering PFC pause storms.',
        'Threshold ordering rule: ECN min/max marking thresholds must sit comfortably below PFC XOFF, and XOFF must leave headroom for in-flight bytes still arriving on the wire.',
      ],
      code: {
        label: 'Lossless TC3 RoCEv2 Queue Policy (Conceptual)',
        language: 'text',
        snippet: `Queue TC3 (UDP/4791 RoCEv2):
  PFC: enabled (XOFF: 400 KB | XON: 320 KB | Headroom: 256 KB)
  ECN/WRED: min=120 KB | max=280 KB | drop_prob=20%
  Scheduling: weighted round-robin, dedicated lossless pool`,
        output: 'ECN signals congestion at 120 KB; DCQCN throttles senders before PFC pauses at 400 KB.',
      },
      callout: {
        tone: 'tip',
        title: 'Rail-Optimized AI Topologies',
        text: 'Large GPU clusters group same-index GPUs across nodes onto shared leaf switches and use adaptive routing or packet spraying to prevent ECMP hash collisions across identical elephant flows.',
      },
    },
  ],
  quiz: [
    {
      id: 'q13-1',
      question: 'VPC A is peered with VPC B, and VPC B is peered with VPC C. Why can instances in VPC A not reach VPC C by default?',
      options: [
        'VPC peering only supports IPv6 link-local addresses.',
        'VPC peering is non-transitive, so traffic cannot traverse an intermediate peered VPC.',
        'Security Groups automatically drop all RFC 1918 traffic across peers.',
        'NAT Gateways block ICMP echoes between peering connections.',
      ],
      correctIndex: 1,
      explanation: 'VPC peering is strictly point-to-point and non-transitive. Use a Transit Gateway (or hub routing appliance) for transitive multi-VPC connectivity.',
    },
    {
      id: 'q13-2',
      question: 'Which cloud construct lets private workloads reach an internal or SaaS service over the provider backbone using a private ENI without NAT hairpinning?',
      options: [
        'PrivateLink (VPC Interface Endpoint)',
        'Internet Gateway with Elastic IP',
        'Stateless Network ACL',
        'Classic Bastion Jump Host',
      ],
      correctIndex: 0,
      explanation: 'PrivateLink maps a target service directly into a subnet via a private Elastic Network Interface, keeping traffic on the provider backbone without public IPs or NAT.',
    },
    {
      id: 'q13-3',
      question: 'In a symmetric 2-tier Spine-Leaf Clos fabric, how many switches does a packet traverse between servers attached to two different leaf switches?',
      options: [
        '1 switch (direct leaf-to-leaf link)',
        '2 switches (two spines)',
        '3 switches (ingress leaf, one spine, egress leaf)',
        'It varies randomly based on STP root bridge election',
      ],
      correctIndex: 2,
      explanation: 'Every leaf connects to every spine with no leaf-to-leaf links, yielding a deterministic 3-switch path (leaf -> spine -> leaf) balanced via ECMP.',
    },
    {
      id: 'q13-4',
      question: 'What is the primary role of SAI (Switch Abstraction Interface) inside SONiC?',
      options: [
        'Encrypting VXLAN tenant payloads over UDP 4789',
        'Replacing BGP with static routes in Redis',
        'Generating Ansible playbooks for leaf switches',
        'Providing a vendor-neutral C API between SONiC control containers and merchant ASIC SDKs',
      ],
      correctIndex: 3,
      explanation: 'SAI abstracts chip-specific SDK calls behind a standardized C interface so SONiC can run unchanged across different merchant silicon platforms.',
    },
    {
      id: 'q13-5',
      question: 'Which UDP destination port carries RoCEv2 RDMA packets across routable L3 AI data center fabrics?',
      options: [
        'UDP 4789',
        'UDP 4791',
        'UDP 3784',
        'UDP 8472',
      ],
      correctIndex: 1,
      explanation: 'RoCEv2 encapsulates InfiniBand transport headers over UDP destination port 4791 (whereas VXLAN uses UDP 4789 and BFD uses UDP 3784).',
    },
    {
      id: 'q13-6',
      question: 'How must ECN marking thresholds and PFC XOFF thresholds be ordered on a lossless RoCEv2 queue to avoid PFC pause storms?',
      options: [
        'Set ECN min above PFC XOFF so PFC handles microbursts first.',
        'Disable ECN whenever PFC is enabled because they conflict.',
        'Set ECN min and max comfortably below PFC XOFF so DCQCN slows senders before pauses trigger.',
        'Set both thresholds equal to 0 KB to force immediate tail drops.',
      ],
      correctIndex: 2,
      explanation: 'ECN marking must engage before PFC XOFF fires so receivers emit CNPs and DCQCN throttles senders smoothly, reserving PFC as a last-resort safety net.',
    },
  ],
  challenge: {
    id: 'ch13',
    title: 'Diagnose a Stalling GPU Training Fabric',
    scenario: 'A 512-GPU training job slowed by 4x right after a leaf switch QoS profile change and a VXLAN tenant MTU test. Inspect the telemetry snippet from leaf-gpu-07 and pinpoint the three key fixes/facts.',
    artifactLabel: 'leaf-gpu-07 Telemetry & Overlay Check',
    artifact: `Switch: leaf-gpu-07 (SONiC 4.2, ASIC: Tomahawk 5)
Port: Ethernet64 (400GbE, TC3 lossless RoCEv2, UDP/4791)
Ingress Buffer Headroom: 256 KB
Configured PFC XOFF Threshold: 400 KB
Configured ECN Min / Max Threshold: 850 KB / 1200 KB
Counters (60s):
  PFC_RX_PAUSE: 0 | PFC_TX_PAUSE: 18,442,910
  ECN_CE_MARKED: 0 | CNP_TX: 0
  GPU Job Step Time: 4.8s (baseline: 1.1s)
Overlay Check:
  VXLAN IPv4 encapsulation overhead: 50 bytes
  Tenant IP payload MTU: 1500 bytes | Underlay IP MTU: 1500 bytes`,
    hint: 'Check which threshold must sit below 400 KB so ECN marks packets before PFC pauses, add 50 bytes to the 1500-byte tenant IP payload for the minimum underlay MTU, and read the RoCEv2 UDP port directly.',
    fields: [
      {
        id: 'f1',
        label: 'Which mechanism threshold is misconfigured above 400 KB (ECN or PFC)?',
        placeholder: 'e.g., ECN',
        match: ['ecn', 'ECN', 'ecn min', 'ECN min', 'ecn threshold', 'ecn min threshold'],
      },
      {
        id: 'f2',
        label: 'Minimum underlay IP MTU (bytes) for unfragmented 1500-byte IPv4 VXLAN payloads',
        placeholder: 'e.g., 1550',
        match: ['1550'],
      },
      {
        id: 'f3',
        label: 'RoCEv2 UDP destination port shown on Ethernet64',
        placeholder: 'e.g., 4791',
        match: ['4791'],
      },
    ],
  },
};
