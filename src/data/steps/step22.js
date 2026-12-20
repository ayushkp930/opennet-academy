export default {
  number: 22,
  slug: 'step22',
  title: 'Blockchain P2P: libp2p, DHT & GossipSub',
  preset: 'p2p-gossipsub',
  hasSubnetCalc: false,
  objectives: [
    'Decode composable multiaddrs and contrast TCP + Noise/Yamux with QUIC transports.',
    'Trace Kademlia XOR DHT routing and iterative FIND_NODE lookups.',
    'Optimize GossipSub v1.1/v1.2 meshes and NAT traversal with AutoNAT, Relay v2, and DCUtR.',
  ],
  slides: [
    {
      id: 's22-1',
      title: 'multiaddr & Cryptographic PeerIds',
      summary: 'libp2p replaces brittle ip:port strings with self-describing multiaddrs that stack protocols and bind cryptographic identity directly into the address.',
      points: [
        'Composable tuples: Protocols nest left-to-right (/ip4/.../udp/9000/quic-v1/p2p/<PeerId>), supporting IPv4, IPv6, DNS, TCP, QUIC, WebTransport, and relays.',
        'PeerId binding: Derived from a multihash of the peer’s public key (commonly Ed25519), stopping impersonation even if IPs change.',
        'Transport agility: Operators add new encapsulations without rewriting application routing or peer-discovery layers.',
      ],
      code: {
        label: 'Examples of direct QUIC and relayed libp2p multiaddrs',
        language: 'text',
        snippet: `Direct QUIC:
/ip4/203.0.113.10/udp/9000/quic-v1/p2p/12D3KooWRv8K...

Circuit Relay v2 path to a NATed peer:
/ip4/198.51.100.2/tcp/4001/p2p/12D3KooWRelay.../p2p-circuit/p2p/12D3KooWTarget...`,
      },
    },
    {
      id: 's22-2',
      title: 'Transports: TCP + Noise/Yamux vs QUIC',
      summary: 'libp2p modularizes transport, encryption, and stream multiplexing on TCP, while QUIC collapses all three into one UDP stack.',
      points: [
        'TCP stack: Raw TCP needs a negotiated security layer (Noise XX handshake or TLS 1.3) plus a stream multiplexer (Yamux; legacy mplex is deprecated).',
        'QUIC (quic-v1): Integrates TLS 1.3 encryption and independent multiplexed streams over UDP with zero TCP head-of-line blocking between streams.',
        'Handshake speed: QUIC merges transport and crypto negotiation into fewer RTTs and supports connection migration when mobile/edge IPs shift.',
        'Operational tip: Dual-stack TCP + QUIC so nodes behind strict UDP-blocking enterprise firewalls still peer reliably.',
      ],
      callout: {
        tone: 'info',
        title: 'Why Noise XX?',
        text: 'Noise XX performs a 3-message ephemeral Diffie-Hellman handshake with mutual static-key authentication and forward secrecy — authenticating both PeerIds without needing Web PKI certificate authorities.',
      },
    },
    {
      id: 's22-3',
      title: 'Kademlia XOR DHT & FIND_NODE',
      summary: 'Kademlia organizes peers across a 256-bit keyspace using XOR distance so any node locates any peer or record in O(log N) hops.',
      points: [
        'XOR metric properties: d(a, b) = a XOR b is symmetric, satisfies the triangle inequality, and is unidirectional (unique distance per target, so lookups converge).',
        'k-buckets: Routing tables group peers by shared prefix length — dense coverage nearby, logarithmic sparse pointers farther away.',
        'Iterative FIND_NODE: Queries α (typically 3) closest known peers concurrently, asking each for its k (typically 20) closest peers to the target ID.',
        'Core RPCs: PING checks liveness, PUT_VALUE / STORE publishes records, FIND_NODE discovers peers, and GET_VALUE / GET_PROVIDERS locates content.',
      ],
      code: {
        label: '1-byte XOR distance intuition (real DHT uses 256-bit SHA-256 IDs)',
        language: 'text',
        snippet: `Node A:  0x5A = 0101 1010
Node B:  0x6C = 0110 1100
A XOR B: 0x36 = 0011 0110 (decimal 54) -> 2 leading zero bits (shared prefix length = 2)`,
      },
    },
    {
      id: 's22-4',
      title: 'GossipSub v1.1 / v1.2 Mesh Dynamics',
      summary: 'GossipSub blends a fast full-message overlay mesh with lazy metadata gossip, peer scoring, and large-block duplicate suppression.',
      points: [
        'Mesh degree D: Each node eagerly pushes full payloads to D topic peers (Ethereum uses D = 8, D_low = 6, D_high = 12, D_lazy = 6).',
        'GRAFT & PRUNE: Heartbeats repair undersized meshes with GRAFT and trim oversized meshes with PRUNE (often attaching Peer Exchange records and backoff).',
        'IHAVE / IWANT: Non-mesh gossip peers exchange small IHAVE message-ID lists; receivers issue IWANT only for unseen IDs.',
        'IDONTWANT (v1.2): Upon receiving a large block or blob, a node sends IDONTWANT to mesh peers so neighbors abort redundant in-flight pushes.',
        'v1.1 hardening: Peer scoring penalizes invalid messages, missed deliveries, and IP colocation; flood publishing sends self-originated blocks to high-scoring peers.',
      ],
      callout: {
        tone: 'tip',
        title: 'Why IDONTWANT Matters at Scale',
        text: 'With multi-megabyte blocks or DA blobs arriving from multiple mesh peers near-simultaneously, IDONTWANT slashes duplicate inbound bandwidth sharply without increasing mesh latency.',
      },
    },
    {
      id: 's22-5',
      title: 'NAT Traversal: AutoNAT, Relay v2 & DCUtR',
      summary: 'Home and cloud-NATed nodes reach direct P2P connectivity by probing reachability, bootstrapping via bounded relays, and hole punching.',
      points: [
        'AutoNAT: Node asks random public peers to dial back its advertised multiaddrs, classifying reachability as Public, Private (behind NAT), or Unknown.',
        'Circuit Relay v2: Private peers reserve rate-, byte-, and time-limited relay slots purely for lightweight signaling rather than bulk block traffic.',
        'DCUtR upgrade: Direct Connection Upgrade through Relay exchanges CONNECT messages over the relay to estimate RTT, then sends SYNC for simultaneous dialing.',
        'Hole punching: Both peers fire outbound UDP/TCP packets at ~RTT/2 offset so both stateful NATs open matching pinholes and drop the relay.',
      ],
      code: {
        label: 'DCUtR hole-punch coordination sequence',
        language: 'text',
        snippet: `1. Peer B reserves /p2p-circuit slot on Public Relay R
2. Peer A dials B via R (relayed stream established)
3. DCUtR: A -> B CONNECT (A's candidate addrs)  [measures RTT]
4. DCUtR: B -> A CONNECT (B's candidate addrs)
5. DCUtR: A -> B SYNC; both dial directly at ~RTT/2 -> Relay closed`,
      },
    },
  ],
  quiz: [
    {
      id: 'q22-1',
      question: 'What primary advantage does a libp2p multiaddr provide over a plain host:port string?',
      options: [
        'It automatically bypasses all corporate firewalls without relays',
        'It compresses 256-bit block headers into 32 bytes',
        'It guarantees zero packet loss over UDP links',
        'It composes stacked transports and embeds the cryptographic PeerId directly in one self-describing address',
      ],
      correctIndex: 3,
      explanation: 'multiaddrs encode protocol layers left-to-right (IP, transport, relay, PeerId), avoiding hardcoded assumptions about IPv4 vs IPv6 or TCP vs QUIC.',
    },
    {
      id: 'q22-2',
      question: 'When running libp2p over raw TCP instead of QUIC, which pair of layers must be added?',
      options: [
        'BGP and ICMPv6',
        'A security layer (Noise or TLS 1.3) and a stream multiplexer (such as Yamux)',
        'OSPF and DNSSEC',
        'HTTP/2 and OCSP stapling',
      ],
      correctIndex: 1,
      explanation: 'QUIC provides built-in TLS 1.3 and multiplexed streams natively; TCP requires negotiating encryption (Noise/TLS) and multiplexing (Yamux) separately.',
    },
    {
      id: 'q22-3',
      question: 'Which Kademlia RPC returns the k closest known peers to a target ID during an iterative DHT lookup?',
      options: [
        'FIND_NODE',
        'GRAFT',
        'IWANT',
        'SYNC',
      ],
      correctIndex: 0,
      explanation: 'FIND_NODE drives Kademlia’s O(log N) iterative routing by returning up to k peers minimizing XOR distance to the queried key.',
    },
    {
      id: 'q22-4',
      question: 'In GossipSub, how do non-mesh peers learn about and fetch messages they missed from the eager mesh?',
      options: [
        'They broadcast raw blocks to the entire DHT',
        'They lower D_high to zero until disconnected',
        'They receive IHAVE metadata announcements and request missing payloads with IWANT',
        'They open Circuit Relay v2 sessions to every peer in the subnet',
      ],
      correctIndex: 2,
      explanation: 'Lazy gossip sends compact IHAVE lists of message IDs to D_lazy non-mesh peers; any node lacking an ID replies with IWANT for the full payload.',
    },
    {
      id: 'q22-5',
      question: 'What problem does the IDONTWANT control message introduced in GossipSub v1.2 specifically solve?',
      options: [
        'NAT hairpinning failures on IPv4 routers',
        'Wasted bandwidth from mesh peers pushing duplicate copies of already-received large blocks or blobs',
        'Stale routing entries inside Kademlia k-buckets',
        'Signature malleability in Noise XX handshakes',
      ],
      correctIndex: 1,
      explanation: 'IDONTWANT notifies mesh neighbors immediately after a peer receives a large message ID so they cancel redundant full-body transmissions.',
    },
    {
      id: 'q22-6',
      question: 'Which libp2p component determines whether a node is publicly dialable or stuck behind a NAT by requesting dial-backs from remote peers?',
      options: [
        'Yamux',
        'Circuit Relay v2',
        'GossipSub Peer Scoring',
        'AutoNAT',
      ],
      correctIndex: 3,
      explanation: 'AutoNAT asks independent public peers to dial back candidate multiaddrs to classify whether the local node is Public or Private behind NAT.',
    },
  ],
  challenge: {
    id: 'ch22',
    title: 'libp2p Address, XOR DHT & GossipSub Trace',
    scenario: 'Inspect the libp2p node trace below and determine the UDP listening port, 1-byte Kademlia XOR distance, GossipSub v1.2 duplicate-suppression message, and NAT hole-punching upgrade protocol.',
    artifactLabel: 'libp2p-node-debug.log',
    artifact: `local_multiaddr: /ip4/198.51.100.44/udp/9000/quic-v1/p2p/12D3KooWBx9kQ
reachability: Private (detected via AutoNAT) -> reserving Circuit Relay v2 slot
hole_punch_upgrade: <UPGRADE_PROTO> negotiating CONNECT + SYNC for direct UDP

kademlia_lookup (1-byte toy IDs):
  self_id   = 0x5A (0101 1010)
  target_id = 0x6C (0110 1100)
  xor_dist  = <HEX_OR_DEC>

gossipsub_v1.2:
  received 1.8 MiB block 0x9f2a -> broadcast <SUPPRESS_MSG> to 7 mesh peers`,
    hint: 'UDP port sits right after /udp/. 0x5A XOR 0x6C = 0x36 (54). GossipSub v1.2 added IDONTWANT; direct upgrade through a relay is DCUtR.',
    fields: [
      {
        id: 'f1',
        label: 'UDP listening port in local_multiaddr',
        placeholder: 'e.g. 9000',
        match: ['9000'],
      },
      {
        id: 'f2',
        label: 'Kademlia XOR distance between 0x5A and 0x6C (hex like 0x36 or decimal)',
        placeholder: 'e.g. 0x36 or 54',
        match: ['0x36', '36', '54'],
      },
      {
        id: 'f3',
        label: 'GossipSub v1.2 control message suppressing duplicate block pushes',
        placeholder: 'e.g. IDONTWANT',
        match: ['idontwant'],
      },
      {
        id: 'f4',
        label: 'Protocol coordinating simultaneous hole punching over a relay',
        placeholder: 'e.g. DCUtR',
        match: ['dcutr'],
      },
    ],
  },
};
