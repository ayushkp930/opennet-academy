export default {
  number: 8,
  slug: 'step08',
  title: 'IPv6 Addressing & Neighbor Discovery',
  preset: 'arp-exchange',
  hasSubnetCalc: false,
  objectives: [
    'Read and compress 128-bit IPv6 addresses strictly according to RFC 5952.',
    'Differentiate Global Unicast, ULA, Link-Local, and IPv6 multicast scopes including solicited-node addresses.',
    'Trace Neighbor Discovery (RS/RA/NS/NA/DAD), SLAAC vs DHCPv6 M/O flags, and IPv4-to-IPv6 transition mechanisms.',
  ],
  slides: [
    {
      id: 's08-1',
      title: '128-Bit Architecture & RFC 5952 Formatting',
      summary: 'IPv6 expands addresses to 128 bits written as eight 16-bit hex groups with strict canonical shortening rules.',
      points: [
        'Structure: Eight colon-separated hextets (16 bits / 4 hex digits each), totaling 128 bits; standard LAN subnets are always /64 so SLAAC works cleanly.',
        'Leading zero suppression: Remove leading zeros inside each hextet (0db8 becomes db8, and 0000 becomes 0), and always use lowercase hexadecimal letters.',
        'Double-colon compression (::): Replace the single longest contiguous run of two or more all-zero hextets with :: — never use :: twice because expansion would be ambiguous.',
        'RFC 5952 tie-breakers: Never compress a single 16-bit zero field with :: (write :0:), and when two zero runs have equal length, compress the leftmost run.',
        'Point-to-point links: RFC 6164 recommends /127 prefixes on inter-router links to mitigate neighbor-cache exhaustion attacks.',
      ],
      code: {
        label: 'RFC 5952 canonical compression examples',
        language: 'text',
        snippet: 'Full vs canonical compressed form',
        output: `2001:0db8:0000:0000:0001:0000:0000:000a -> 2001:db8::1:0:0:a  (leftmost run compressed)
2001:0DB8:0000:0042:0000:0000:0000:0001 -> 2001:db8:0:42::1   (longest run, lowercase)
fe80:0000:0000:0000:0000:0000:0000:0001 -> fe80::1`,
      },
    },
    {
      id: 's08-2',
      title: 'Address Scopes: GUA, ULA, Link-Local & Multicast',
      summary: 'Every IPv6 interface carries multiple addresses simultaneously, and IPv6 replaces broadcast entirely with scoped multicast.',
      points: [
        'Global Unicast (GUA, 2000::/3): Globally routable public addresses (typically a /48 site allocation subdivided into /56 branches and /64 subnets).',
        'Unique Local (ULA, fc00::/7, in practice fd00::/8): Privately generated prefixes using a random 40-bit Global ID for internal routing without internet reachability.',
        'Link-Local (fe80::/10, generated within fe80::/64): Mandatory on every IPv6-enabled interface, non-routable off-link, and requires a zone ID (fe80::1%eth0) when referenced directly.',
        'Special unicast addresses: ::1/128 is loopback, ::/128 is unspecified (used during DAD/DHCPv6 boot), and 2001:db8::/32 is reserved solely for documentation.',
        'Key multicast groups (ff00::/8): ff02::1 (all nodes on link), ff02::2 (all routers on link), and ff02::1:ffxx:xxxx (solicited-node multicast derived from the last 24 bits of a unicast IP).',
      ],
      callout: {
        tone: 'info',
        title: 'No Broadcast in IPv6',
        text: 'IPv6 eliminates Layer 3 broadcast completely. Instead of interrupting every NIC on a subnet like IPv4 ARP, Neighbor Discovery targets the solicited-node multicast group matching only the target address final 24 bits.',
      },
    },
    {
      id: 's08-3',
      title: 'Neighbor Discovery Protocol (NDP): RS, RA, NS, NA & DAD',
      summary: 'ICMPv6 NDP replaces ARP, ICMP Router Discovery, and Redirect using five message types protected by a Hop Limit of 255.',
      preset: 'arp-exchange',
      points: [
        'Router Solicitation (RS, Type 133) & Advertisement (RA, Type 134): Hosts query ff02::2 on boot; routers reply on ff02::1 with link prefix, MTU, default gateway (router link-local), and SLAAC/DHCPv6 flags.',
        'Neighbor Solicitation (NS, Type 135) & Advertisement (NA, Type 136): Replaces ARP by sending NS to the target solicited-node multicast (ff02::1:ffxx:xxxx) and receiving a unicast NA with the link-layer MAC.',
        'Duplicate Address Detection (DAD): Before activating any new address (tentative state), a host sends an NS from :: to its own solicited-node group; any NA reply flags a duplicate.',
        'Hop Limit = 255 defense (RFC 4861): Receivers silently discard NDP messages whose Hop Limit is less than 255, preventing off-link attackers from forging spoofed RA/NA packets.',
        'Neighbor Unreachability Detection & Redirect (Type 137): NDP tracks neighbor states (INCOMPLETE, REACHABLE, STALE, DELAY, PROBE) and guides hosts to a better on-link next hop.',
      ],
      code: {
        label: 'Viewing the IPv6 neighbor table (NDP cache)',
        language: 'bash',
        snippet: 'ip -6 neigh show dev eth0',
        output: `fe80::1 lladdr cc:dd:ee:00:00:01 router REACHABLE
2001:db8:10::25 lladdr 52:54:00:91:ab:02 STALE
fe80::a8bb:ccff:fedd:ee01 lladdr aa:bb:cc:dd:ee:01 DELAY`,
      },
    },
    {
      id: 's08-4',
      title: 'SLAAC, Privacy Addresses & DHCPv6 M/O Flags',
      summary: 'Router Advertisement A, M, and O flags coordinate stateless autoconfiguration (SLAAC) and stateful or stateless DHCPv6.',
      points: [
        'SLAAC (A flag = 1): Host combines the advertised /64 prefix with a 64-bit Interface Identifier (IID), sets the router link-local IP as default gateway, and completes DAD.',
        'Interface ID privacy: Legacy modified EUI-64 embedded the NIC MAC (privacy leak); modern OSes generate stable opaque IIDs (RFC 7217) plus rotating temporary privacy addresses (RFC 8981) for outbound connections.',
        'M=0, O=0 (Pure SLAAC + RDNSS): Host generates its address via SLAAC and reads DNS servers from RA Option 25 (RDNSS, RFC 8106) without running DHCPv6.',
        'M=0, O=1 (Stateless DHCPv6): Host generates its IP address via SLAAC, then contacts DHCPv6 (UDP 546/547) solely for extra options such as DNS servers, domain search list, or NTP.',
        'M=1, O=1 or 0 (Stateful DHCPv6): Host obtains its IPv6 address and options from a DHCPv6 server; note DHCPv6 itself never supplies a default gateway — the RA still provides it.',
      ],
      code: {
        label: 'Sample radvd Router Advertisement snippet',
        language: 'text',
        snippet: 'interface eth0 { ... }',
        output: `interface eth0 {
  AdvSendAdvert on;
  AdvManagedFlag off;      # M = 0 (do not use stateful DHCPv6 for IP)
  AdvOtherConfigFlag on;   # O = 1 (use stateless DHCPv6 for DNS/options)
  prefix 2001:db8:10::/64 {
    AdvOnLink on;
    AdvAutonomous on;      # A = 1 (enable SLAAC)
  };
};`,
      },
      callout: {
        tone: 'warning',
        title: 'DHCPv6 Never Provides a Default Gateway',
        text: 'Even with M=1 stateful DHCPv6, clients learn their default router strictly from the IPv6 Router Advertisement source link-local address. Filtering ICMPv6 Type 134 breaks connectivity.',
      },
    },
    {
      id: 's08-5',
      title: 'Transition: Dual-Stack, Happy Eyeballs v2 & NAT64',
      summary: 'Coexistence strategies let IPv6-only networks reach legacy IPv4 services reliably while preferring native IPv6.',
      points: [
        'Dual-Stack: Hosts and routers run IPv4 and IPv6 independently in parallel; simplest migration path though it does not eliminate public IPv4 exhaustion.',
        'Happy Eyeballs v2 (RFC 8305): Clients issue AAAA and A lookups together, prefer IPv6 first, and race an IPv4 TCP/QUIC connection if IPv6 has not connected within ~250 ms.',
        'NAT64 + DNS64 (RFC 6052 / 6147): On IPv6-only LANs, DNS64 synthesizes AAAA records under the well-known prefix 64:ff9b::/96 (for example 64:ff9b::198.51.100.1) so NAT64 gateways translate to IPv4.',
        '464XLAT (RFC 6877): Adds a client-side translator (CLAT) for legacy apps that hardcode IPv4 literals, allowing mobile carriers to run single-stack IPv6 cores.',
        'Minimum MTU and PMTUD: IPv6 routers never fragment packets in transit; every link must carry at least 1280 bytes, so firewalls MUST permit ICMPv6 Packet Too Big (Type 2).',
      ],
      callout: {
        tone: 'tip',
        title: 'Never Block Essential ICMPv6',
        text: 'Blocking all ICMPv6 breaks NDP (Types 133–136), DAD, and Path MTU Discovery (Type 2), causing mysterious stalls where small requests succeed but large TLS certificates hang.',
      },
    },
  ],
  quiz: [
    {
      id: 'q08-1',
      question: 'Which IPv6 representation strictly complies with RFC 5952 canonical formatting for 2001:0DB8:0000:0000:0005:0000:0000:0001?',
      options: [
        '2001:db8::5::1',
        '2001:db8::5:0:0:1',
        '2001:db8:0:0:5::1',
        '2001:0db8::5:0:0:1',
      ],
      correctIndex: 1,
      explanation: 'RFC 5952 requires lowercase hex, stripped leading zeros per hextet, only one :: compression, and when two zero runs tie in length (two hextets each), compressing the leftmost run.',
    },
    {
      id: 'q08-2',
      question: 'When Host A resolves the MAC address of 2001:db8:10::1f4a on the local link, which destination IPv6 address does its Neighbor Solicitation (NS) use?',
      options: [
        'ff02::1 (All Nodes)',
        '255.255.255.255 (Broadcast)',
        'ff02::2 (All Routers)',
        'ff02::1:ff00:1f4a (Solicited-Node Multicast)',
      ],
      correctIndex: 3,
      explanation: 'Solicited-node multicast combines ff02::1:ff00:0/104 with the last 24 bits of the target unicast address (00:1f4a), minimizing NIC interrupts compared to IPv4 ARP broadcasts.',
    },
    {
      id: 'q08-3',
      question: 'Why must IPv6 nodes verify that an incoming Router Advertisement (RA) or Neighbor Advertisement (NA) has a Hop Limit of 255?',
      options: [
        'To guarantee the message originated on the local link and was not routed from off-link',
        'To signal support for jumbo Ethernet frames above 9000 bytes',
        'To indicate that the sender supports DHCPv6 stateful leases',
        'To prevent duplicate TCP sequence numbers during Happy Eyeballs',
      ],
      correctIndex: 0,
      explanation: 'Any router forwarding an IPv6 packet decrements Hop Limit by at least 1, so requiring Hop Limit = 255 (RFC 4861) ensures off-link attackers cannot forge NDP messages.',
    },
    {
      id: 'q08-4',
      question: 'A Router Advertisement arrives with flags A=1, M=0, and O=1. How does an IPv6 host configure itself?',
      options: [
        'Uses stateful DHCPv6 for its IPv6 address and ignores the RA prefix',
        'Uses pure SLAAC and refuses to contact any DHCPv6 server',
        'Generates its address via SLAAC and queries stateless DHCPv6 for additional options like DNS',
        'Disables IPv6 and falls back to APIPA 169.254.0.0/16',
      ],
      correctIndex: 2,
      explanation: 'A=1 enables SLAAC for address generation; M=0 disables stateful DHCPv6 address leasing; O=1 tells the host to query stateless DHCPv6 for other options such as DNS servers and search domains.',
    },
    {
      id: 'q08-5',
      question: 'Which IPv6 prefix is designated as the well-known prefix for NAT64 translation of IPv4 destinations?',
      options: ['fe80::/10', 'fd00::/8', '64:ff9b::/96', '2001:db8::/32'],
      correctIndex: 2,
      explanation: 'RFC 6052 reserves 64:ff9b::/96 as the well-known prefix for embedding 32-bit IPv4 addresses into IPv6 packets forwarded through a NAT64 gateway.',
    },
    {
      id: 'q08-6',
      question: 'Which ICMPv6 message MUST firewalls allow so IPv6 hosts can recover when a downstream link has a smaller MTU than 1500 bytes?',
      options: [
        'ICMPv6 Echo Request (Type 128)',
        'ICMPv6 Packet Too Big (Type 2)',
        'ICMPv6 Redirect (Type 137)',
        'ICMPv6 Parameter Problem (Type 4)',
      ],
      correctIndex: 1,
      explanation: 'Because IPv6 routers do not perform in-flight fragmentation, senders rely on ICMPv6 Packet Too Big (Type 2) to learn the path MTU (minimum 1280 bytes). Blocking it causes blackhole hangs.',
    },
  ],
  challenge: {
    id: 'ch08',
    title: 'IPv6 Addressing & NDP Configuration Audit',
    scenario: 'Inspect the router advertisement flags and host interface snapshot below, then supply the canonical address, solicited-node multicast group, scope label, and configuration mode.',
    artifactLabel: 'IPv6 Host & RA Diagnostic Snapshot',
    artifact: `Host Interface: eth0 (MAC 52:54:00:ab:cd:ef)
Uncompressed GUA: 2001:0DB8:0000:0000:0000:0000:0012:0034/64
Link-Local:       fe80::5054:ff:feab:cdef/64
Internal ULA:     fd42:9a11:0004::10/64
Received RA:      HopLimit=255 | Flags: A=1 M=0 O=1 | Router=fe80::1`,
    hint: 'Apply RFC 5952 compression (lowercase, longest run once), append the last 24 bits (12:0034) to ff02::1:ff, and remember M=0 O=1 means stateless DHCPv6 alongside SLAAC.',
    fields: [
      { id: 'f1', label: 'RFC 5952 compressed GUA (omit /64)', placeholder: 'e.g. 2001:db8::...', match: ['2001:db8::12:34'] },
      { id: 'f2', label: 'Solicited-node multicast for GUA', placeholder: 'e.g. ff02::1:ff...', match: ['ff02::1:ff12:34', 'ff02::1:ff12:0034'] },
      { id: 'f3', label: 'Address scope of fd42:9a11:0004::10', placeholder: 'e.g. GUA / ULA / Link-Local', match: ['ula', 'unique local', 'unique local address'] },
      { id: 'f4', label: 'DHCPv6 mode signaled by M=0, O=1', placeholder: 'e.g. stateful or stateless', match: ['stateless', 'stateless dhcpv6'] },
    ],
  },
};
