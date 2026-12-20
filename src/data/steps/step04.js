export default {
  number: 4,
  slug: 'step04',
  title: 'Switching, MAC, ARP & VLANs (802.1Q)',
  preset: 'arp-exchange',
  hasSubnetCalc: false,
  objectives: [
    'Decode Ethernet II frame headers and trace how L2 switches populate CAM tables to forward, flood, or filter frames.',
    'Explain ARP broadcast requests, unicast replies, cache states, and ARP spoofing defenses.',
    'Configure VLAN segmentation with IEEE 802.1Q trunks and prevent Layer 2 loops using STP/RSTP and BPDU Guard.',
  ],
  slides: [
    {
      id: 's04-1',
      title: 'Ethernet II Frames & MAC Addresses',
      summary: 'Every wired LAN frame relies on 48-bit MAC addresses for hop-by-hop delivery and a CRC-32 trailer to discard corrupted bits.',
      points: [
        '48-bit MAC structure: Written as six hex pairs (e.g., aa:11:22:33:44:01). The first 24 bits form the vendor OUI, and the remaining 24 bits uniquely identify the interface; FF:FF:FF:FF:FF:FF is the Layer 2 broadcast address.',
        'Frame layout: Preamble/SFD (sync), Dst MAC (6B), Src MAC (6B), optional 802.1Q tag (4B), EtherType (2B: 0x0800 IPv4, 0x0806 ARP, 0x86DD IPv6), Payload (46–1500B), and FCS CRC-32 trailer (4B).',
        'Runt and jumbo frames: Frames shorter than 64 bytes total are dropped as runts; standard max payload is 1500B (jumbo frames reach 9000B inside storage/AI fabrics).',
        'Scope limit: MAC addresses are significant only on the local broadcast domain — routers discard and replace them at every Layer 3 hop.',
      ],
    },
    {
      id: 's04-2',
      title: 'Switch Learning, CAM Table & Forwarding',
      summary: 'Switches learn source MACs dynamically on ingress ports so repeat unicast traffic travels solely between the two communicating ports.',
      points: [
        'Learn (Src MAC): On every arriving frame, the switch maps the Source MAC + VLAN ID to the ingress port inside its hardware CAM (Content Addressable Memory) table, resetting the aging timer (typically 300 s).',
        'Forward (Known Unicast): If the Destination MAC exists on a different port in the same VLAN, the frame exits solely out that port.',
        'Flood (Unknown Unicast, Broadcast, Multicast): If the Destination MAC is missing from the table (or is FF:FF:FF:FF:FF:FF), the switch floods the frame out every other port in that VLAN except the ingress port.',
        'Filter (Same Port): If Src and Dst live on the same port (e.g., behind a downstream switch), the frame is silently dropped.',
      ],
      code: {
        label: 'Checking dynamic CAM entries on an access switch',
        language: 'text',
        snippet: 'switch# show mac address-table dynamic',
        output: `Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  10    aa11.2233.4401    DYNAMIC     Gi0/1
  10    bb22.3344.5502    DYNAMIC     Gi0/2
  10    ccdd.ee00.0001    DYNAMIC     Gi0/24`,
      },
    },
    {
      id: 's04-3',
      title: 'ARP Request, Reply & Security Risks',
      summary: 'Before sending an IPv4 packet on Ethernet, a host uses ARP to discover which MAC address owns the destination (or default gateway) IP.',
      points: [
        'Step 1 — ARP Request (Broadcast): Host A sends Who has 192.168.10.1? Tell 192.168.10.10 with Dst MAC FF:FF:FF:FF:FF:FF and EtherType 0x0806.',
        'Step 2 — ARP Reply (Unicast): Only the IP owner replies directly to Host A with its MAC address (Op=2); both sides cache the mapping.',
        'Linux cache states: REACHABLE (recently verified), STALE (expired, awaiting re-probe), FAILED (no reply on LAN). Gratuitous ARP announces an IP change or detects duplicate IPs.',
        'ARP spoofing threat: Because ARP is stateless and unauthenticated, an attacker can send forged replies to impersonate the gateway (MITM). Mitigate using Dynamic ARP Inspection (DAI) tied to DHCP snooping.',
      ],
      preset: 'arp-exchange',
      code: {
        label: 'Viewing the local ARP neighbor cache in Linux',
        language: 'bash',
        snippet: 'ip neigh show',
        output: `192.168.10.1 dev eth0 lladdr cc:dd:ee:00:00:01 REACHABLE
192.168.10.20 dev eth0 lladdr bb:22:33:44:55:02 STALE`,
      },
    },
    {
      id: 's04-4',
      title: 'VLANs, Access Ports & 802.1Q Trunks',
      summary: 'VLANs carve one physical switch fabric into multiple isolated broadcast domains, and 802.1Q trunk links carry many VLANs over a single cable.',
      points: [
        'Access ports: Carry untagged frames belonging to exactly one VLAN (used for PCs, printers, AP management, or servers).',
        '802.1Q trunk tag (4 bytes): Inserted between Src MAC and EtherType. Contains TPID 0x8100, 3-bit PCP (QoS priority), 1-bit DEI, and a 12-bit VID allowing VLAN IDs 1–4094 (0 and 4095 are reserved).',
        'Native VLAN: The single VLAN carried untagged across a trunk (default 1 — best practice sets it to an unused dummy VLAN to prevent VLAN-hopping attacks).',
        'Inter-VLAN routing: Hosts in different VLANs cannot talk at Layer 2; traffic must cross a Layer 3 router-on-a-stick subinterface or a multilayer switch SVI (Switch Virtual Interface).',
      ],
      callout: {
        tone: 'warning',
        title: 'Native VLAN Mismatch',
        text: 'If Switch A sends VLAN 99 untagged while Switch B assumes untagged frames belong to VLAN 1, traffic leaks directly across separate security zones.',
      },
    },
    {
      id: 's04-5',
      title: 'Broadcast Storms & Spanning Tree (STP / RSTP)',
      summary: 'Because Ethernet frames have no TTL field, redundant switch links require Spanning Tree or link aggregation to prevent infinite broadcast loops.',
      points: [
        'Why loops are catastrophic: One ARP broadcast circulating around a two-switch triangle replicates exponentially at line rate, saturating links and destabilizing CAM tables (MAC flapping) within seconds.',
        'STP election (802.1D / RSTP 802.1w): Switches exchange BPDUs and elect one Root Bridge with the lowest Bridge ID (Priority + MAC; default priority 32768).',
        'Port roles: Root Port (best path to Root on non-root switches), Designated Port (forwarding segment leader), and Alternate/Blocking Port (blocks loops logically until an active link fails).',
        'Edge hardening & LACP: Enable PortFast (skip listening delay) plus BPDU Guard (err-disable port if a rogue switch sends BPDUs) on access ports. Bundle parallel uplinks using LACP (802.3ad) so all links carry traffic without blocking.',
      ],
    },
  ],
  quiz: [
    {
      id: 'q04-1',
      question: 'A switch receives a unicast frame whose destination MAC is NOT yet in its CAM table. What action does the switch perform?',
      options: [
        'Floods the frame out all ports in the same VLAN except the ingress port',
        'Drops the frame and sends an ICMP Destination Unreachable message',
        'Forwards the frame exclusively to the default gateway port',
        'Sends an ARP Request on behalf of the sender',
      ],
      correctIndex: 0,
      explanation: 'Unknown unicast frames are flooded inside their ingress VLAN (excluding the port they arrived on) until the destination responds and the switch learns its port.',
    },
    {
      id: 'q04-2',
      question: 'Which destination MAC address is placed in the Ethernet header of a standard ARP Request frame?',
      options: ['00:00:00:00:00:00', '01:00:5E:00:00:01', 'FF:FF:FF:FF:FF:FF', 'The default gateway MAC'],
      correctIndex: 2,
      explanation: 'The sender does not know the target MAC yet, so ARP Requests broadcast to FF:FF:FF:FF:FF:FF; the matching host answers with a unicast ARP Reply.',
    },
    {
      id: 'q04-3',
      question: 'How many bits are allocated to the VLAN Identifier (VID) in an IEEE 802.1Q tag, and what is the usable VLAN ID range?',
      options: ['8 bits (1–254)', '12 bits (1–4094)', '16 bits (1–65535)', '10 bits (1–1022)'],
      correctIndex: 1,
      explanation: 'The 12-bit VID supports 4,096 values (0–4095), with 0 (priority-tagged) and 4095 reserved, leaving usable VLAN IDs 1 through 4094.',
    },
    {
      id: 'q04-4',
      question: 'Why does a single unblocked physical switching loop cause an immediate Layer 2 outage?',
      options: [
        'Switches drop TCP SYN packets whenever MAC aging exceeds 300 seconds',
        'VLAN tags exceed the Ethernet MTU on every second hop',
        'STP floods ARP replies at 10x lower priority',
        'Ethernet frames lack a TTL field, so broadcasts circulate and multiply forever',
      ],
      correctIndex: 3,
      explanation: 'Unlike IPv4/IPv6 headers, Layer 2 Ethernet frames have no hop-limit counter, allowing broadcast storms and CAM table flapping to consume 100% bandwidth.',
    },
    {
      id: 'q04-5',
      question: 'How does Spanning Tree Protocol (STP) elect the Root Bridge?',
      options: [
        'Lowest Bridge ID (priority first, then lowest MAC address)',
        'Highest IPv4 management address',
        'Switch with the most 10G SFP+ trunk ports',
        'Longest continuous uptime',
      ],
      correctIndex: 0,
      explanation: 'STP compares Bridge Priority (default 32768, configurable in multiples of 4096) and breaks ties with the lowest switch MAC address.',
    },
    {
      id: 'q04-6',
      question: 'Which switch security feature immediately shuts down an edge access port if a user accidentally plugs in a rogue switch sending BPDUs?',
      options: ['Port Security aging', '802.1Q Native tagging', 'BPDU Guard', 'Gratuitous ARP'],
      correctIndex: 2,
      explanation: 'BPDU Guard protects STP topology stability by placing any PortFast edge port that receives a BPDU into an err-disabled state.',
    },
  ],
  challenge: {
    id: 'ch04',
    title: 'Switch CAM, ARP & 802.1Q Trunk Audit',
    scenario: 'Review the switch trunk status, Linux ARP table, and STP candidate summary below to extract the trunk port, VLAN tagging TPID, gateway MAC, and winning Root Bridge priority.',
    artifactLabel: 'l2-audit.txt',
    artifact: `switch# show interfaces trunk
Port      Mode         Encapsulation   Status     Vlans allowed
Gi0/24    on           802.1q (0x8100) trunking   10,20,30

$ ip neigh show
192.168.20.1 dev eth0 lladdr cc:dd:ee:00:00:01 REACHABLE
192.168.20.44 dev eth0 lladdr aa:bb:cc:11:22:33 STALE

STP CANDIDATES:
  SW-ACCESS-1: Priority 32768, MAC 00:11:22:aa:bb:02
  SW-CORE-1  : Priority 24576, MAC 00:11:22:aa:bb:99`,
    hint: 'Copy the trunk port name verbatim, include 0x on the 802.1Q TPID, take the lladdr for 192.168.20.1, and remember STP picks the LOWEST numeric priority first.',
    fields: [
      { id: 'f1', label: '802.1Q trunk interface carrying VLANs 10,20,30', placeholder: 'e.g. Gi0/1', match: ['Gi0/24', 'gi0/24', 'GI0/24'] },
      { id: 'f2', label: 'IEEE 802.1Q TPID / EtherType value', placeholder: 'e.g. 0x0800', match: ['0x8100', '0X8100'] },
      { id: 'f3', label: 'Resolved MAC address for gateway 192.168.20.1', placeholder: 'aa:bb:cc:dd:ee:ff', match: ['cc:dd:ee:00:00:01', 'CC:DD:EE:00:00:01'] },
      { id: 'f4', label: 'Winning STP Root Bridge priority value', placeholder: 'number', match: ['24576'] },
    ],
  },
};
