export default {
  number: 1,
  slug: 'step01',
  title: 'Networking Basics & Topologies',
  preset: 'osi-encapsulation',
  hasSubnetCalc: false,
  objectives: [
    'Classify networks by geographic scope (PAN, LAN, WLAN, MAN, WAN) and distinguish endpoints from intermediary devices.',
    'Compare core physical and logical topologies, including link-scaling tradeoffs in full-mesh and spine-leaf designs.',
    'Differentiate bandwidth, throughput, latency, jitter, duplex mode, collision domains, and broadcast domains.',
  ],
  slides: [
    {
      id: 's01-1',
      title: 'What a Computer Network Connects',
      summary: 'A network links endpoints through intermediary forwarding devices using shared protocols so data moves reliably across local or global distances.',
      points: [
        'Network scopes: PAN covers personal devices over Bluetooth/UWB, LAN serves a home or office floor, WLAN extends a LAN over Wi-Fi, MAN spans a metro campus, and WAN connects remote sites across carrier circuits or the Internet.',
        'Endpoints (hosts): Clients, servers, cameras, and IoT sensors that originate or consume application traffic.',
        'Intermediary devices: Switches, routers, access points, and firewalls that regenerate signals, select forwarding paths, enforce policy, and keep traffic isolated.',
        'Data plane vs control plane: The data plane forwards each frame or packet at line rate, while the control plane builds tables and policies (routing protocols, ARP, security rules).',
      ],
      preset: 'osi-encapsulation',
      callout: {
        tone: 'info',
        title: 'Intranet vs Extranet vs Internet',
        text: 'An intranet is restricted to one organization, an extranet shares controlled access with partners or vendors, and the global Internet interconnects thousands of autonomous networks (ASes).',
      },
    },
    {
      id: 's01-2',
      title: 'Physical & Logical Topologies',
      summary: 'Topology defines how nodes are wired (physical) and how traffic actually flows between them (logical), directly controlling redundancy and cost.',
      points: [
        'Star and Extended Star: Every host connects to a central switch; easy to troubleshoot and isolate a single bad cable, though the central switch is a single point of failure unless redundant.',
        'Full Mesh: Every node connects directly to every other node for maximum fault tolerance, requiring n(n - 1) / 2 point-to-point links, which becomes expensive as n grows.',
        'Partial Mesh and Hub-and-Spoke: Critical core sites interconnect directly while branch offices connect to one or two regional hubs to balance cost against failover.',
        'Bus and Ring (legacy / carrier): Shared coaxial buses suffered severe collisions; modern optical metro rings (e.g., SONET/DWDM) add dual counter-rotating paths for sub-50 ms failover.',
        'Spine-Leaf (Clos): Modern data centers wire every leaf switch to every spine switch so east-west server hops stay deterministic and evenly load-balanced.',
      ],
    },
    {
      id: 's01-3',
      title: 'Bandwidth, Throughput, Latency & Jitter',
      summary: 'High bandwidth moves more bits per second, but responsiveness depends on round-trip latency, consistent jitter, and low packet loss.',
      points: [
        'Bandwidth vs Throughput: Bandwidth is a link maximum in bits per second (bps, Mbps, Gbps); actual throughput is lower due to header overhead, congestion, Wi-Fi airtime, and TCP limits. Divide bps by 8 to convert to bytes per second (100 Mbps ≈ 12.5 MB/s ceiling).',
        'Four latency components: Processing delay (header inspection), queuing delay (buffer wait), transmission/serialization delay (packet bits / link rate), and propagation delay (distance / signal speed, ~5 µs per km in fiber).',
        'RTT (Round-Trip Time): Total time for a probe to reach a destination and for the reply to return, measured in milliseconds (ms).',
        'Jitter and Packet Loss: Jitter is the variation in arrival delay between consecutive packets. Real-time voice and video tolerate modest latency but degrade rapidly under jitter (>30 ms) or loss (>1%).',
      ],
      code: {
        label: 'Measuring RTT, jitter (mdev), and loss with ping',
        language: 'bash',
        snippet: 'ping -c 5 1.1.1.1',
        output: `PING 1.1.1.1 (1.1.1.1) 56(84) bytes of data.
64 bytes from 1.1.1.1: icmp_seq=1 ttl=57 time=12.4 ms
64 bytes from 1.1.1.1: icmp_seq=2 ttl=57 time=13.1 ms
64 bytes from 1.1.1.1: icmp_seq=3 ttl=57 time=12.8 ms
64 bytes from 1.1.1.1: icmp_seq=4 ttl=57 time=14.0 ms
64 bytes from 1.1.1.1: icmp_seq=5 ttl=57 time=12.7 ms

--- 1.1.1.1 ping statistics ---
5 packets transmitted, 5 received, 0% packet loss, time 4006ms
rtt min/avg/max/mdev = 12.400/13.000/14.000/0.548 ms`,
      },
    },
    {
      id: 's01-4',
      title: 'Core Network Hardware & Roles',
      summary: 'Choosing the right intermediary device depends on whether you need signal regeneration, MAC switching, IP routing, wireless access, or stateful inspection.',
      points: [
        'NIC (Network Interface Card): Translates host memory buffers into electrical, optical, or radio signals and carries a burned-in MAC address.',
        'Repeater / Hub (Layer 1): Blindly repeats raw electrical bits out every other port; shares bandwidth across all attached devices and is obsolete in modern LANs.',
        'Switch (Layer 2): Uses hardware ASICs and a MAC address table to send frames directly between source and destination ports at full link speed.',
        'Router (Layer 3): Connects distinct IP subnets and forwards packets across networks using routing tables, longest prefix match, and gateways.',
        'Firewall & Access Point: Stateful firewalls inspect sessions and enforce allow/deny policy; wireless APs bridge 802.11 radio frames onto wired Ethernet.',
      ],
      callout: {
        tone: 'warning',
        title: 'Why Hubs Vanished',
        text: 'A 100 Mbps hub forces every connected host to share one half-duplex wire. One transmitting node locks out the others, and simultaneous sends trigger collisions and backoff timers.',
      },
    },
    {
      id: 's01-5',
      title: 'Duplex, Collision Domains & Broadcast Domains',
      summary: 'Switches eliminate collisions by isolating each port, while routers and VLANs limit how far broadcast traffic can spread.',
      points: [
        'Half-duplex vs Full-duplex: Half-duplex alternates send and receive on a shared medium (classic hubs, legacy coax, Wi-Fi radio); full-duplex transmits and receives simultaneously on separate twisted-pair lanes or fiber strands.',
        'Collision Domain: Set of devices whose frames can collide if sent at the same instant. Hubs create one giant collision domain; each Ethernet switch port is its own collision domain.',
        'Broadcast Domain: Set of devices that receive a Layer 2 broadcast frame (FF:FF:FF:FF:FF:FF). By default, all ports on an unconfigured switch share one broadcast domain; routers and VLAN boundaries stop broadcasts.',
        'Duplex mismatch symptom: One side set to full-duplex and the other to half-duplex triggers late collisions, CRC errors, and sluggish throughput even on healthy cabling.',
      ],
      callout: {
        tone: 'tip',
        title: 'Quick Field Rule',
        text: 'Every switch port = separate collision domain. Every router interface or VLAN = separate broadcast domain.',
      },
    },
  ],
  quiz: [
    {
      id: 'q01-1',
      question: 'How many direct point-to-point WAN links are required to wire 6 regional offices in a full-mesh topology?',
      options: ['12 links', '15 links', '18 links', '30 links'],
      correctIndex: 1,
      explanation: 'A full mesh uses n(n - 1) / 2 links. For n = 6 sites: 6 × 5 / 2 = 15 bidirectional links.',
    },
    {
      id: 'q01-2',
      question: 'Ignoring protocol header overhead, what is the theoretical maximum transfer rate in megabytes per second (MB/s) on a 100 Mbps link?',
      options: ['100 MB/s', '80 MB/s', '50 MB/s', '12.5 MB/s'],
      correctIndex: 3,
      explanation: 'Network rates use bits per second while file sizes usually use bytes (8 bits). Dividing 100 Mbps by 8 gives 12.5 MB/s before framing overhead.',
    },
    {
      id: 'q01-3',
      question: 'Which device places each attached host in its own collision domain while keeping all default ports inside a single broadcast domain?',
      options: ['Layer 2 Ethernet switch', 'Layer 1 repeater hub', 'Layer 3 router', 'Fiber media converter'],
      correctIndex: 0,
      explanation: 'Switches buffer and forward frames per port in full-duplex mode, isolating collisions per port while still flooding broadcasts within the same VLAN.',
    },
    {
      id: 'q01-4',
      question: 'A 1 Gbps office fiber circuit only delivers 340 Mbps of real file transfer speed due to congestion and TCP overhead. Which term describes 340 Mbps?',
      options: ['Bandwidth', 'Propagation delay', 'Throughput', 'Jitter'],
      correctIndex: 2,
      explanation: 'Bandwidth is the theoretical link capacity (1 Gbps), whereas throughput measures the actual data rate achieved across the path (340 Mbps).',
    },
    {
      id: 'q01-5',
      question: 'Users on a VoIP call report choppy, robotic audio even though average RTT is only 22 ms and packet loss is 0%. Which metric is most likely spiking?',
      options: ['Clock skew', 'Jitter', 'MTU ceiling', 'Bandwidth reservation'],
      correctIndex: 1,
      explanation: 'Jitter is variation in packet inter-arrival times. Large delay swings starve or overflow VoIP playout buffers, causing distorted speech.',
    },
    {
      id: 'q01-6',
      question: 'What is the primary operational limitation of a legacy Ethernet hub compared with a modern switch?',
      options: [
        'All ports share one half-duplex collision domain and receive every frame',
        'Hubs cannot pass IPv4 packets without manual static routes',
        'Hubs encrypt payloads using outdated WEP keys',
        'Hubs decrement the IP TTL field on every frame',
      ],
      correctIndex: 0,
      explanation: 'A hub operates strictly at Layer 1 and repeats raw signals out every port, forcing half-duplex contention and exposing every frame to all ports.',
    },
  ],
  challenge: {
    id: 'ch01',
    title: 'Branch Core Topology & Link Audit',
    scenario: 'Inspect the branch design diagram and baseline WAN probe below, then enter the exact link count, byte-rate ceiling, broadcast domain count, and voice-quality metric.',
    artifactLabel: 'branch-audit.txt',
    artifact: `CORE WAN TOPOLOGY: 5 branch routers wired in a FULL MESH
CIRCUIT CAPACITY : 200 Mbps symmetric fiber
CAMPUS LAN       : Router R1 separates VLAN 10 (Staff) and VLAN 20 (Voice)
                   Each VLAN terminates on a 24-port L2 managed switch

$ ping -c 4 198.51.100.10
rtt min/avg/max/mdev = 14.2/38.6/91.4/27.8 ms   (0% packet loss)`,
    hint: 'Use n(n - 1) / 2 for the full-mesh link count, divide Mbps by 8 for theoretical MB/s, count one broadcast domain per VLAN, and name the metric represented by mdev (delay variation).',
    fields: [
      { id: 'f1', label: 'Direct links in a 5-router full mesh', placeholder: 'e.g. 6', match: ['10', '10 links'] },
      { id: 'f2', label: 'Theoretical max rate in MB/s for 200 Mbps', placeholder: 'e.g. 12.5', match: ['25', '25 MB/s', '25MB/s'] },
      { id: 'f3', label: 'Broadcast domains across VLAN 10 and VLAN 20', placeholder: 'e.g. 1', match: ['2', '2 domains'] },
      { id: 'f4', label: 'Metric shown by mdev (variation in packet delay)', placeholder: 'one word', match: ['jitter', 'Jitter', 'JITTER'] },
    ],
  },
};
