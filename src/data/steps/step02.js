export default {
  number: 2,
  slug: 'step02',
  title: 'OSI & TCP/IP Encapsulation',
  preset: 'osi-encapsulation',
  hasSubnetCalc: false,
  objectives: [
    'Map the 7 OSI layers to the 4 practical TCP/IP layers and explain how each layer abstracts complexity.',
    'Identify the exact Protocol Data Unit (PDU) and header fields added during encapsulation from Layer 7 to Layer 1.',
    'Trace header changes across switches and routers, including TTL decrement, L2 rewriting, and MTU/MSS overhead.',
  ],
  slides: [
    {
      id: 's02-1',
      title: 'Why Layered Models Exist',
      summary: 'Layered architectures separate hardware signaling from application logic so protocols can evolve independently without rewriting the whole stack.',
      points: [
        'OSI 7-layer reference model: Application (7), Presentation (6), Session (5), Transport (4), Network (3), Data Link (2), Physical (1) — ideal for structured troubleshooting and shared vocabulary.',
        'TCP/IP 4-layer stack: Application (OSI 5–7 combined), Transport (OSI 4), Internet (OSI 3), and Network Access / Link (OSI 1–2 combined) — reflects how Linux, Windows, and RFC protocols are actually coded.',
        'Peer-layer illusion: Your browser speaks HTTP directly to the web server, while lower layers secretly handle port multiplexing, routing, MAC framing, and optical bits.',
        'Interoperability: Swapping Wi-Fi for fiber replaces Layers 1–2 without modifying TCP, IP, TLS, or HTTP.',
      ],
      preset: 'osi-encapsulation',
    },
    {
      id: 's02-2',
      title: 'Upper Layers (L7–L5): Application Semantics',
      summary: 'Upper layers turn user intent into structured, encoded, and synchronized messages before transport segmentation begins.',
      points: [
        'Layer 7 (Application): Defines application protocols used by software — HTTP/HTTPS, DNS, SMTP, SSH, and gRPC — not the browser or GUI window itself.',
        'Layer 6 (Presentation): Handles character encoding (UTF-8), data serialization (JSON, Protobuf), compression, and TLS encryption/formatting.',
        'Layer 5 (Session): Manages dialog setup, checkpoints, keepalives, and teardown between communicating application processes (e.g., RPC sessions or NetBIOS).',
        'Real-world note: Modern protocols such as HTTP/3 and TLS 1.3 blend OSI L5–L7 responsibilities inside user-space libraries, which is why TCP/IP groups them together.',
      ],
    },
    {
      id: 's02-3',
      title: 'PDUs & Lower Layers (L4–L1)',
      summary: 'Each lower layer wraps the payload above it in its own header — and Layer 2 also appends a trailer — creating a distinct Protocol Data Unit (PDU).',
      points: [
        'Layer 4 — Segment (TCP) / Datagram (UDP): Adds source and destination ports, sequence numbers, and reliability flags for process-to-process delivery.',
        'Layer 3 — Packet (IPv4 / IPv6): Adds source and destination IP addresses, Protocol/Next Header ID (6 = TCP, 17 = UDP), and TTL / Hop Limit for end-to-end routing.',
        'Layer 2 — Frame (Ethernet / Wi-Fi): Adds source and destination MAC addresses, EtherType (0x0800 IPv4, 0x86DD IPv6, 0x0806 ARP), and a 4-byte FCS CRC-32 trailer for error detection.',
        'Layer 1 — Bits: Converts frames into voltage transitions on copper, light pulses on fiber, or RF symbols on Wi-Fi.',
      ],
      callout: {
        tone: 'tip',
        title: 'Classic Layer Mnemonic (L1 to L7)',
        text: 'Please Do Not Throw Sausage Pizza Away — Physical, Data Link, Network, Transport, Session, Presentation, Application.',
      },
    },
    {
      id: 's02-4',
      title: 'Encapsulation & Decapsulation on the Wire',
      summary: 'Senders wrap data top-down (L7 to L1), switches forward frames unchanged, routers swap L2 headers and decrement TTL, and receivers unwrap bottom-up.',
      points: [
        'At the sender: HTTP bytes become a TCP segment, then an IPv4 packet, then an Ethernet frame (with FCS trailer), then bits on the wire.',
        'Across a Layer 2 switch: The switch checks only the destination MAC and VLAN tag; IP addresses and TTL remain untouched.',
        'Across a Layer 3 router: The router strips the incoming L2 frame, verifies the IPv4 header checksum, decrements TTL by 1 (dropping at 0), performs a routing lookup, and builds a brand-new L2 header for the next hop.',
        'At the receiver: Each layer strips its header, checks integrity (FCS, IP/TCP checksums), uses EtherType, IP Protocol, and Port numbers to demultiplex upward to the listening socket.',
      ],
      code: {
        label: 'Trimmed tshark dissection showing nested protocol headers',
        language: 'bash',
        snippet: 'tshark -r sample.pcap -c 1 -V',
        output: `Frame 1: 118 bytes on wire
Ethernet II, Src: aa:11:22:33:44:01, Dst: cc:dd:ee:00:00:01, Type: IPv4 (0x0800)
Internet Protocol Version 4, Src: 10.0.1.10, Dst: 93.184.216.34
    Time to Live: 64
    Protocol: TCP (6)
Transmission Control Protocol, Src Port: 51240, Dst Port: 443, Seq: 1, Len: 52
    [Options: MSS 1460]
Hypertext Transfer Protocol 2`,
      },
    },
    {
      id: 's02-5',
      title: 'MTU, Overhead & Troubleshooting by Layer',
      summary: 'Every wrapper header consumes link capacity, and picking the right troubleshooting order isolates failures in minutes instead of hours.',
      points: [
        'Ethernet MTU budget: Standard Ethernet payload MTU is 1500 bytes (excluding the 14-byte header and 4-byte FCS trailer).',
        'TCP MSS calculation: Subtracting a minimal 20-byte IPv4 header and 20-byte TCP header leaves 1460 bytes of TCP payload (MSS) per segment. IPv6 adds a 40-byte header, lowering default MSS to 1440 bytes.',
        'Tunnel overhead warning: VPNs (WireGuard, IPsec, VXLAN) insert extra headers; if Path MTU Discovery fails due to blocked ICMP Fragmentation Needed messages, large packets silently blackhole.',
        'Isolation strategies: Use bottom-up (cable/link → ARP/VLAN → ping/route → TCP port → TLS/HTTP) for dead connections, or divide-and-conquer starting at Layer 3 (ping) to halve the search space immediately.',
      ],
      callout: {
        tone: 'info',
        title: 'Header Cost Matters',
        text: 'A tiny 1-byte interactive SSH keystroke still carries 20 B IPv4 + 20 B TCP + 14 B Ethernet + 4 B FCS = 58 bytes of framing overhead before TLS/SSH encryption.',
      },
    },
  ],
  quiz: [
    {
      id: 'q02-1',
      question: 'What is the standard Protocol Data Unit (PDU) name at OSI Layer 3 (Network)?',
      options: ['Frame', 'Segment', 'Packet', 'Bit'],
      correctIndex: 2,
      explanation: 'Layer 4 uses Segments (TCP) or Datagrams (UDP), Layer 3 uses Packets, Layer 2 uses Frames, and Layer 1 transmits Bits.',
    },
    {
      id: 'q02-2',
      question: 'When a standard IPv4 router forwards a packet to the next hop, what changes inside the headers?',
      options: [
        'IPv4 TTL decreases by 1 and the Layer 2 Ethernet header is rewritten for the next hop',
        'Source and destination IP addresses are always swapped',
        'TCP source and destination ports are stripped and rebuilt',
        'Both TTL and Layer 2 MAC addresses stay completely unchanged',
      ],
      correctIndex: 0,
      explanation: 'Routers preserve end-to-end IP addresses (unless performing NAT), decrement TTL by 1 to prevent routing loops, recompute the IPv4 header checksum, and rewrite the L2 frame header.',
    },
    {
      id: 'q02-3',
      question: 'Which EtherType value in an Ethernet II header indicates that the encapsulated payload is an IPv4 packet?',
      options: ['0x0806', '0x8100', '0x86DD', '0x0800'],
      correctIndex: 3,
      explanation: '0x0800 identifies IPv4, 0x0806 identifies ARP, 0x8100 marks an 802.1Q VLAN tag, and 0x86DD identifies IPv6.',
    },
    {
      id: 'q02-4',
      question: 'With a 1500-byte Ethernet MTU, a minimal 20-byte IPv4 header, and a minimal 20-byte TCP header (no options), what is the maximum TCP payload (MSS)?',
      options: ['1440 bytes', '1460 bytes', '1482 bytes', '1500 bytes'],
      correctIndex: 1,
      explanation: 'Ethernet MTU counts the L3 packet inside the frame: 1500 - 20 (IPv4) - 20 (TCP) = 1460 bytes of TCP payload.',
    },
    {
      id: 'q02-5',
      question: 'Which OSI layer detects bit corruption across a single wire hop using the Ethernet Frame Check Sequence (FCS)?',
      options: ['Layer 1 (Physical)', 'Layer 3 (Network)', 'Layer 2 (Data Link)', 'Layer 4 (Transport)'],
      correctIndex: 2,
      explanation: 'The Data Link layer appends a 4-byte CRC-32 FCS trailer to every Ethernet frame and drops corrupted frames before forwarding them up the stack.',
    },
    {
      id: 'q02-6',
      question: 'A client resolves DNS, pings the server, and completes a TCP handshake on port 443, yet the browser rejects the connection due to an expired X.509 certificate. Which layer boundary is failing?',
      options: ['Layer 1 (Physical)', 'Layer 2 (Data Link)', 'Layer 3 (Network)', 'Layers 6–7 (Presentation / Application)'],
      correctIndex: 3,
      explanation: 'Successful ping and TCP handshake prove L1–L4 reachability. TLS certificate validation sits in the Presentation/Application layers (TCP/IP Application layer).',
    },
  ],
  challenge: {
    id: 'ch02',
    title: 'Wire Dissection & Hop Header Trace',
    scenario: 'Read the captured frame leaving Client A toward an access switch and gateway router. Identify the encapsulated L4 protocol, the IPv4 TTL after crossing the router, the Layer 2 PDU name, and the standard IPv4 TCP MSS.',
    artifactLabel: 'capture-hop-trace.txt',
    artifact: `PATH: Client A ---> L2 Switch ---> L3 Router ---> Internet

Ethernet II, Type: IPv4 (0x0800), Frame MTU: 1500 bytes
IPv4 Header (20 bytes, no options):
    Src: 10.20.1.15   Dst: 198.51.100.44
    Time to Live: 64
    Protocol: 6
TCP Header (20 bytes, no options):
    Src Port: 49812   Dst Port: 443`,
    hint: 'IPv4 Protocol 6 maps to TCP (17 is UDP). Switches leave TTL unchanged; routers subtract 1. Subtract both 20-byte headers from the 1500-byte MTU to get MSS.',
    fields: [
      { id: 'f1', label: 'Layer 4 protocol matching IPv4 Protocol 6', placeholder: 'e.g. UDP', match: ['TCP', 'tcp', 'Tcp'] },
      { id: 'f2', label: 'IPv4 TTL immediately after leaving the router', placeholder: 'number', match: ['63'] },
      { id: 'f3', label: 'Protocol Data Unit (PDU) name at Layer 2', placeholder: 'one word', match: ['frame', 'Frame', 'FRAME'] },
      { id: 'f4', label: 'TCP MSS in bytes (1500 MTU, 20B IPv4, 20B TCP)', placeholder: 'number', match: ['1460', '1460 bytes'] },
    ],
  },
};
