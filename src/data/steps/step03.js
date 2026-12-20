export default {
  number: 3,
  slug: 'step03',
  title: 'Binary, IPv4, CIDR & Subnetting',
  preset: 'nat-translation',
  hasSubnetCalc: true,
  objectives: [
    'Convert seamlessly between 8-bit binary octets and dotted-decimal IPv4 addresses using positional weights.',
    'Distinguish RFC 1918 private, CGNAT, loopback, link-local, multicast, and publicly routable IPv4 ranges.',
    'Calculate network IDs, broadcast addresses, masks, and VLSM plans quickly — and verify every result in the live Subnet Calculator tab.',
  ],
  slides: [
    {
      id: 's03-1',
      title: 'Binary Math & Octet Place Values',
      summary: 'An IPv4 address is simply one 32-bit binary integer split into four 8-bit octets so humans can read each byte from 0 to 255.',
      points: [
        'Octet bit weights (left to right): 128, 64, 32, 16, 8, 4, 2, 1. Every bit set to 1 adds its positional weight; all eight 1s equal 255.',
        'Fast decimal-to-binary: Subtract the largest weight that fits until reaching zero. Example: 130 = 128 + 2 → 10000010.',
        'Bitwise AND rule: Routers and operating systems determine a host subnet ID by applying a bitwise AND between the IP address and its subnet mask.',
        'Boundary rule: Every octet must stay between 0 and 255; values like 192.168.1.300 are invalid IPv4 addresses.',
      ],
      preset: 'nat-translation',
    },
    {
      id: 's03-2',
      title: 'Special IPv4 Ranges & RFC 1918',
      summary: 'Not all IPv4 addresses are routable on the global Internet; dedicated RFC blocks isolate internal networks, carrier NAT, diagnostics, and multicast.',
      points: [
        'RFC 1918 Private Space: 10.0.0.0/8 (10.x.x.x), 172.16.0.0/12 (172.16.x.x through 172.31.x.x), and 192.168.0.0/16. Dropped by public Internet routers.',
        'CGNAT (RFC 6598): 100.64.0.0/10 (100.64–100.127), used by ISPs and mobile carriers for shared NAT444 and also adopted by overlay meshes like Tailscale.',
        'Loopback (127.0.0.0/8): Refers to the local host stack without leaving the NIC (127.0.0.1 = localhost).',
        'Link-Local / APIPA (169.254.0.0/16): Auto-assigned when DHCP fails; reachable only inside the local broadcast domain (also used by cloud metadata endpoints like 169.254.169.254).',
        'Multicast (224.0.0.0/4) & Broadcast (255.255.255.255): Group delivery (OSPF, mDNS) and local all-hosts delivery.',
      ],
      callout: {
        tone: 'warning',
        title: 'Classic Exam Trap: 172.32.x.x',
        text: 'RFC 1918 ends at 172.31.255.255 (/12). Addresses like 172.32.0.1 or 192.169.1.1 are publicly routable, not private.',
      },
    },
    {
      id: 's03-3',
      title: 'CIDR Prefix Length & Host Math',
      summary: 'Classless Inter-Domain Routing (/prefix) replaces rigid Class A/B/C boundaries with contiguous 1-bits defining the network portion.',
      points: [
        'Host bits formula: h = 32 - prefix. Total addresses = 2^h. Standard usable host count = 2^h - 2 (reserving Network ID with all host bits 0, and Broadcast with all host bits 1).',
        'Common /24 to /30 sizes: /24 = 256 total (254 usable), /25 = 128 (126), /26 = 64 (62), /27 = 32 (30), /28 = 16 (14), /29 = 8 (6), /30 = 4 (2 usable).',
        'Modern point-to-point & host routes: /31 (RFC 3021) assigns 2 usable IPs with no wasted network/broadcast; /32 identifies exactly 1 host (loopback or firewall rule).',
        'Wildcard mask: Bitwise inverse of the subnet mask (255.255.255.255 minus mask), used in OSPF areas and ACL rules (e.g., /26 mask 255.255.255.192 → wildcard 0.0.0.63).',
      ],
      callout: {
        tone: 'tip',
        title: 'Try the Live Subnet Calculator Tab',
        text: 'Open the Subnet Calculator tab in this module to inspect binary masks, wildcard bits, RFC scope, and exact usable host ranges for any IPv4/CIDR input.',
      },
    },
    {
      id: 's03-4',
      title: 'Fast Mental Subnetting (Block-Size Method)',
      summary: 'Find the single octet where the mask is neither 255 nor 0, compute the block size, and step by multiples to nail any subnet in seconds.',
      points: [
        'Step 1 — Convert prefix to mask: /26 sets 26 leading 1-bits = 255.255.255.192 (two 1-bits in the 4th octet: 128 + 64 = 192).',
        'Step 2 — Block size (magic number): 256 - 192 = 64. Subnets start at multiples of 64: .0, .64, .128, .192.',
        'Step 3 — Bracket the IP: For 192.168.10.130/26, 130 falls between 128 and 191, so Network ID = 192.168.10.128 and Broadcast = 192.168.10.191.',
        'Step 4 — Usable range: First usable is Network + 1 (.129); last usable is Broadcast - 1 (.190).',
      ],
      code: {
        label: 'Inspecting 192.168.10.130/26 with ipcalc',
        language: 'bash',
        snippet: 'ipcalc 192.168.10.130/26',
        output: `Address:   192.168.10.130       11000000.10101000.00001010.10 000010
Netmask:   255.255.255.192 = 26 11111111.11111111.11111111.11 000000
Wildcard:  0.0.0.63             00000000.00000000.00000000.00 111111
Network:   192.168.10.128/26    11000000.10101000.00001010.10 000000
HostMin:   192.168.10.129
HostMax:   192.168.10.190
Broadcast: 192.168.10.191
Hosts/Net: 62                   (Private Internet, RFC 1918)`,
      },
    },
    {
      id: 's03-5',
      title: 'VLSM & Route Summarization (Supernetting)',
      summary: 'Allocate the largest subnets first with VLSM to prevent fragmentation, and summarize contiguous aligned blocks to shrink router tables.',
      points: [
        'VLSM rule: Always assign subnets from largest host requirement down to smallest so each block lands cleanly on its natural power-of-two boundary.',
        'Carving 10.20.0.0/24: Engineering (100 hosts) gets 10.20.0.0/25 (126 usable); Sales (50 hosts) gets 10.20.0.128/26 (62 usable); IoT (20 hosts) gets 10.20.0.192/27 (30 usable); WAN link gets 10.20.0.224/30 (2 usable).',
        'No overlaps: Every subnet ends exactly one address before the next begins, leaving .228–.255 free for future growth.',
        'Supernetting (CIDR aggregation): Four contiguous /24 blocks aligned on a multiple of 4 (e.g., 10.50.0.0/24 through 10.50.3.0/24) summarize into a single 10.50.0.0/22 route entry.',
      ],
    },
  ],
  quiz: [
    {
      id: 'q03-1',
      question: 'What is the decimal value of the 8-bit binary octet 11010100?',
      options: ['196', '208', '210', '212'],
      correctIndex: 3,
      explanation: 'Add the positional weights for every 1 bit: 128 + 64 + 16 + 4 = 212.',
    },
    {
      id: 'q03-2',
      question: 'Which IPv4 address belongs to RFC 1918 private address space?',
      options: ['172.32.0.1', '172.24.5.10', '100.64.1.1', '192.169.1.1'],
      correctIndex: 1,
      explanation: 'RFC 1918 defines 172.16.0.0/12 (172.16.0.0–172.31.255.255). 100.64.1.1 is CGNAT (RFC 6598), while 172.32.0.1 and 192.169.1.1 are public.',
    },
    {
      id: 'q03-3',
      question: 'How many usable IPv4 host addresses exist inside a standard /27 subnet?',
      options: ['30', '32', '62', '14'],
      correctIndex: 0,
      explanation: 'A /27 leaves 32 - 27 = 5 host bits: 2^5 = 32 total addresses minus network and broadcast = 30 usable hosts.',
    },
    {
      id: 'q03-4',
      question: 'Which dotted-decimal subnet mask corresponds to a /26 CIDR prefix?',
      options: ['255.255.255.128', '255.255.255.224', '255.255.255.192', '255.255.255.240'],
      correctIndex: 2,
      explanation: 'A /26 leaves 2 network bits in the fourth octet (11000000 binary = 128 + 64 = 192), giving 255.255.255.192.',
    },
    {
      id: 'q03-5',
      question: 'What is the broadcast address of the subnet containing 10.5.12.75/26?',
      options: ['10.5.12.63', '10.5.12.95', '10.5.12.255', '10.5.12.127'],
      correctIndex: 3,
      explanation: 'For /26, block size is 64 (0, 64, 128, 192). IP .75 sits in the 10.5.12.64/26 block whose broadcast is 10.5.12.127.',
    },
    {
      id: 'q03-6',
      question: 'What is the smallest CIDR prefix that can hold 500 usable IPv4 hosts in a single subnet?',
      options: ['/24', '/23', '/22', '/25'],
      correctIndex: 1,
      explanation: 'A /24 holds 254 usable hosts (too small). A /23 leaves 9 host bits (512 - 2 = 510 usable hosts), cleanly fitting 500 hosts.',
    },
  ],
  challenge: {
    id: 'ch03',
    title: 'Campus Subnet Allocation Audit',
    scenario: 'A VLAN interface was configured with host address 172.16.40.198/26. Verify its exact subnet boundaries using mental block math or the live Subnet Calculator tab.',
    artifactLabel: 'vlan-interface.cfg',
    artifact: `interface Vlan40
 description Engineering West Floor
 ip address 172.16.40.198/26
!
TASK: Compute the subnet Network ID, Broadcast address,
      Usable host count, and Dotted-Decimal Subnet Mask.`,
    hint: 'Open the Subnet Calculator tab and enter 172.16.40.198 with prefix /26 (block size 64: .0, .64, .128, .192).',
    fields: [
      { id: 'f1', label: 'Network ID (no /prefix)', placeholder: 'e.g. 172.16.40.0', match: ['172.16.40.192'] },
      { id: 'f2', label: 'Broadcast address', placeholder: 'e.g. 172.16.40.63', match: ['172.16.40.255'] },
      { id: 'f3', label: 'Usable host count', placeholder: 'number', match: ['62'] },
      { id: 'f4', label: 'Subnet mask (dotted decimal)', placeholder: 'e.g. 255.255.255.0', match: ['255.255.255.192'] },
    ],
  },
};
