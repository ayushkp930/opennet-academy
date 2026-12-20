export default {
  number: 5,
  slug: 'step05',
  title: 'Routing, Gateways & NAT/PAT',
  preset: 'nat-translation',
  hasSubnetCalc: false,
  objectives: [
    'Trace when a host delivers directly over ARP versus sending frames to its default gateway MAC.',
    'Select the winning routing table entry using Longest Prefix Match (LPM) and compare Administrative Distance, static, OSPF, and BGP roles.',
    'Explain NAT/PAT address-and-port translation tables, ICMP Time Exceeded traceroute mechanics, and CGNAT caveats.',
  ],
  slides: [
    {
      id: 's05-1',
      title: 'Local Delivery vs Default Gateway',
      summary: 'A host always decides between local ARP delivery and routing through its gateway by comparing masked network prefixes before building a frame.',
      points: [
        'Same-subnet check: If (DstIP AND Mask) equals (SrcIP AND Mask), the host ARPs directly for DstIP and sends the frame straight across the switch.',
        'Remote-subnet decision: If prefixes differ, the IP packet keeps the remote DstIP intact, while the Ethernet header sets Dst MAC to the Default Gateway router interface.',
        'Hop-by-hop rewriting: Each router strips the incoming L2 header, decrements IPv4 TTL by 1, resolves the next-hop gateway via its routing table, and writes a fresh L2 header.',
        'Missing gateway symptom: Hosts can still ping neighbors inside their own VLAN, yet every Internet or cross-VLAN packet fails immediately.',
      ],
    },
    {
      id: 's05-2',
      title: 'Routing Tables & Longest Prefix Match (LPM)',
      summary: 'When multiple routes match a destination IP, routers always prefer the most specific prefix (highest /number) before checking Administrative Distance or metric.',
      points: [
        'Rule 1 — Longest Prefix Match: A /24 always beats a /16, which always beats the /0 default route (0.0.0.0/0), regardless of protocol or metric.',
        'Rule 2 — Administrative Distance (AD): If two different routing sources advertise the exact same prefix, lower AD wins: Connected (0), Static (1), eBGP (20), OSPF (110), RIP (120).',
        'Rule 3 — Metric & ECMP: Inside the same protocol and prefix, lowest cost/metric wins; tied equal-cost routes enable ECMP load balancing across parallel links.',
        'Default route (0.0.0.0/0): The gateway of last resort that matches every IPv4 destination when no narrower prefix exists.',
      ],
      code: {
        label: 'Inspecting the kernel IPv4 routing table on Linux',
        language: 'bash',
        snippet: 'ip route show',
        output: `default via 192.168.10.1 dev eth0 proto dhcp metric 100
10.40.0.0/16 via 172.16.0.1 dev wg0
10.40.12.0/24 via 172.16.0.5 dev wg0
192.168.10.0/24 dev eth0 proto kernel scope link src 192.168.10.25`,
      },
    },
    {
      id: 's05-3',
      title: 'Static vs Dynamic Routing (OSPF & BGP)',
      summary: 'Small stubs rely on static routes, internal campuses run link-state IGPs like OSPF, and the global Internet stitches Autonomous Systems together with BGP.',
      points: [
        'Static routes: Manually configured paths with AD 1; zero CPU/bandwidth overhead and predictable behavior, but require manual edits when a link fails.',
        'OSPF (Interior Gateway Protocol): Link-state protocol that shares topology LSAs inside an Autonomous System and runs Dijkstra SPF to pick lowest-cost loop-free paths (IP protocol 89).',
        'BGP (Exterior Gateway Protocol): Path-vector protocol running over TCP port 179 between Autonomous Systems (ISPs, clouds, CDNs). Selects paths using policy attributes such as LOCAL_PREF and AS_PATH rather than simple bandwidth.',
        'Why both exist: OSPF converges rapidly inside one organization, while BGP scales to over 950,000 global prefixes and enforces commercial peering policies.',
      ],
    },
    {
      id: 's05-4',
      title: 'NAT & PAT (Port Address Translation)',
      summary: 'PAT maps thousands of private RFC 1918 sockets onto a single public IPv4 address by rewriting each flow to a unique public source port.',
      points: [
        'Static 1:1 NAT: Maps one private IP permanently to one public IP (common for exposing dedicated servers or DMZ appliances).',
        'Dynamic NAT Pool: Assigns a temporary public IP from a pool; runs out quickly when concurrent users exceed pool size.',
        'PAT / NAPT (Overload): Rewrites both source IP and source port so many internal hosts share one public IPv4 address simultaneously — tracking each active flow in a state table.',
        'NAT terminology: Inside Local (private host 192.168.1.10:51234), Inside Global (public rewritten 203.0.113.5:40001), Outside Global (remote server 198.51.100.44:443).',
      ],
      preset: 'nat-translation',
      callout: {
        tone: 'warning',
        title: 'NAT Is Not a Firewall',
        text: 'Unsolicited inbound traffic fails under PAT simply because no mapping exists, yet NAT offers zero inspection of outbound malware, encrypted payloads, or allowed ports. Pair it with explicit stateful firewall rules.',
      },
    },
    {
      id: 's05-5',
      title: 'ICMP, Traceroute & CGNAT Realities',
      summary: 'ICMP reports forwarding errors and drives traceroute via TTL expiration, while carrier-grade NAT and asymmetric paths complicate modern reachability.',
      points: [
        'Key ICMP types: Type 8 (Echo Request) and Type 0 (Echo Reply) drive ping; Type 3 (Destination Unreachable, code 4 for Fragmentation Needed); Type 11 (Time Exceeded) triggers whenever TTL hits 0.',
        'How traceroute works: Sends probes starting at TTL=1, incrementing to 2, 3, 4… Each router that drops TTL to 0 returns ICMP Type 11, revealing every hop IP and latency.',
        'CGNAT (100.64.0.0/10): ISPs stack a second NAT layer upstream of home routers (double NAT), breaking traditional inbound port forwarding and motivating hole-punching or IPv6.',
        'Asymmetric routing pitfall: If outbound packets exit Firewall A while replies return via Firewall B without shared session state, stateful NAT or conntrack silently drops the flow.',
      ],
    },
  ],
  quiz: [
    {
      id: 'q05-1',
      question: 'A router holds routes for 0.0.0.0/0, 10.0.0.0/8, 10.20.0.0/16, and 10.20.4.0/24. Which route forwards a packet destined to 10.20.4.55?',
      options: ['10.20.0.0/16', '10.20.4.0/24', '10.0.0.0/8', '0.0.0.0/0'],
      correctIndex: 1,
      explanation: 'Longest Prefix Match always chooses the narrowest matching prefix, so /24 beats /16, /8, and /0.',
    },
    {
      id: 'q05-2',
      question: 'Host 192.168.10.25/24 sends an HTTPS packet to 198.51.100.80. What is the Destination MAC address in the frame leaving the host NIC?',
      options: [
        'The MAC address of 198.51.100.80',
        'FF:FF:FF:FF:FF:FF broadcast',
        'The MAC address of the access switch management interface',
        'The MAC address of the Default Gateway router (192.168.10.1)',
      ],
      correctIndex: 3,
      explanation: '198.51.100.80 is outside the local /24 subnet, so the host keeps Dst IP remote while addressing the Layer 2 frame to its Default Gateway MAC.',
    },
    {
      id: 'q05-3',
      question: 'How does traceroute uncover every Layer 3 router along a path to a remote host?',
      options: [
        'It downloads each router BGP table over port 179',
        'It sets the Ethernet broadcast flag on successive frames',
        'It sends probes with incrementing IP TTL (1, 2, 3...) to trigger ICMP Time Exceeded replies',
        'It requests full hop lists via DNS PTR records',
      ],
      correctIndex: 2,
      explanation: 'Each intermediate router decrements TTL; when TTL reaches 0, the router drops the packet and sends ICMP Type 11 (Time Exceeded) back to the sender.',
    },
    {
      id: 'q05-4',
      question: 'What distinguishes PAT (Port Address Translation / NAT Overload) from Static 1:1 NAT?',
      options: [
        'PAT multiplexes many private hosts behind one public IP using unique mapped source ports',
        'PAT operates strictly at Layer 2 using MAC addresses',
        'PAT works only for IPv6 addresses without ports',
        'PAT disables return traffic for all established TCP sessions',
      ],
      correctIndex: 0,
      explanation: 'Static NAT ties one private IP to one public IP, whereas PAT rewrites both source IP and ephemeral source port so thousands of flows share one public IP.',
    },
    {
      id: 'q05-5',
      question: 'Which dynamic routing protocol runs between Autonomous Systems on the global Internet over TCP port 179?',
      options: ['OSPF', 'RIP', 'ARP', 'BGP'],
      correctIndex: 3,
      explanation: 'BGP (Border Gateway Protocol) is the Internet exterior path-vector routing protocol and establishes neighbor sessions over TCP port 179.',
    },
    {
      id: 'q05-6',
      question: 'A router learns the exact same prefix 10.50.0.0/16 via both a Static route (AD 1) and OSPF (AD 110). Which route is installed in the forwarding table?',
      options: [
        'OSPF, because dynamic protocols always override static entries',
        'The Static route, because lower Administrative Distance wins on identical prefixes',
        'Both routes split traffic 50/50 automatically',
        'Neither route; the conflict triggers a drop entry',
      ],
      correctIndex: 1,
      explanation: 'When prefix lengths match identically, routers compare Administrative Distance (trustworthiness). AD 1 (Static) beats AD 110 (OSPF).',
    },
  ],
  challenge: {
    id: 'ch05',
    title: 'Longest Prefix Match & PAT Translation Trace',
    scenario: 'Use the routing table and active PAT translation snapshot below to trace destination 10.40.12.140 and identify the public NAT mapping and TTL-expiry ICMP type.',
    artifactLabel: 'route-and-nat.txt',
    artifact: `ROUTING TABLE:
  0.0.0.0/0         via 203.0.113.1   dev wan0
  10.40.0.0/16      via 172.16.0.1    dev wg0
  10.40.12.0/24     via 172.16.0.5    dev wg0
  10.40.12.128/26   via 172.16.0.9    dev wg0

NAT / PAT TABLE:
  Proto  Inside Local         Inside Global         Outside Global
  tcp    192.168.10.25:53102  203.0.113.14:42100    198.51.100.80:443`,
    hint: 'Check whether .140 falls inside 10.40.12.128/26 (.128–.191). Copy the exact Inside Global IP:port string, and recall the numeric ICMP Type for Time Exceeded.',
    fields: [
      { id: 'f1', label: 'Winning prefix for destination 10.40.12.140', placeholder: 'e.g. 10.40.0.0/16', match: ['10.40.12.128/26'] },
      { id: 'f2', label: 'Next-hop gateway IP for the winning route', placeholder: 'e.g. 172.16.0.1', match: ['172.16.0.9'] },
      { id: 'f3', label: 'Inside Global IP:Port mapped for 192.168.10.25:53102', placeholder: 'ip:port', match: ['203.0.113.14:42100'] },
      { id: 'f4', label: 'ICMP Type returned when IPv4 TTL expires (traceroute)', placeholder: 'number', match: ['11', 'Type 11', 'type 11'] },
    ],
  },
};
