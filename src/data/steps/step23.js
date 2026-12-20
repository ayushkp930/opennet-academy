export default {
  number: 23,
  slug: 'step23',
  title: 'L2 Rollups, RPC Security & Eclipse/Sybil Defense',
  preset: 'p2p-gossipsub',
  hasSubnetCalc: false,
  objectives: [
    'Trace L2 rollup transaction lifecycles across sequencers, batchers, and EIP-4844 DA blobs.',
    'Harden blockchain JSON-RPC endpoints against privileged namespace leaks, SSRF, and query DoS.',
    'Distinguish Sybil from Eclipse attacks and deploy subnet/ASN bucketing and stake-backed defenses.',
  ],
  slides: [
    {
      id: 's23-1',
      title: 'L2 Rollups: Sequencer, Batcher & DA Blobs',
      summary: 'Rollups execute transactions off-chain for throughput while inheriting L1 settlement and Data Availability guarantees.',
      points: [
        'Sequencer role: Orders L2 transactions and issues fast soft confirmations; centralized sequencers require L1 force-inclusion queues to curb censorship.',
        'Batcher & EIP-4844 blobs: Type-3 blob transactions post compressed batches inside 128 KiB blobs with KZG commitments, pruned after ~4096 epochs (~18 days) under a separate blob_base_fee market.',
        'Optimistic settlement: State roots are assumed valid unless a challenger submits a successful fraud/fault proof within the ~7-day challenge window.',
        'ZK settlement: Validity proofs (SNARK/STARK) mathematically certify every state transition immediately on L1 verification.',
      ],
      callout: {
        tone: 'info',
        title: 'Why Blob Pruning Works',
        text: 'Nodes only need historical L2 batch blobs long enough for challengers or indexers to verify state transitions and archive them — avoiding permanent L1 full-node state bloat.',
      },
    },
    {
      id: 's23-2',
      title: 'JSON-RPC Exposure & Engine API Hardening',
      summary: 'Unprotected node RPC ports let attackers drain wallets, stall validators, or hijack consensus-execution control links.',
      points: [
        'Public vs control ports: Execution HTTP/WS (8545/8546) serves chain reads; Engine API (8551) connects the consensus and execution clients and must require an HS256 JWT secret on private links.',
        'Privileged namespaces: Never expose admin_*, debug_*, or personal_* externally — debug traces crush CPU/RAM, and admin peers let attackers manipulate topology.',
        'Zero hot keys: Disable unlocked signing accounts on RPC nodes; accept only pre-signed eth_sendRawTransaction payloads signed in offline wallets or HSMs.',
      ],
      code: {
        label: 'Hardened Ethereum execution RPC flags (example)',
        language: 'bash',
        snippet: `geth --http --http.addr 127.0.0.1 --http.port 8545 \
  --http.api eth,net,web3 \
  --http.vhosts rpc.internal.example \
  --authrpc.addr 127.0.0.1 --authrpc.port 8551 \
  --authrpc.jwtsecret /etc/secrets/jwt.hex`,
      },
    },
    {
      id: 's23-3',
      title: 'SSRF, DNS Rebinding & RPC DoS Defenses',
      summary: 'Even read-only RPC nodes fail under unbounded queries, malformed browser origins, or SSRF pivots into cloud metadata endpoints.',
      points: [
        'Host & CORS checks: Reject wildcard CORS on sensitive endpoints and validate Host headers strictly to block browser DNS-rebinding attacks against localhost RPCs.',
        'SSRF prevention: Any webhook, subgraph, or resolver proxy must block loopback, RFC 1918, and cloud metadata targets like 169.254.169.254.',
        'Expensive query limits: Cap eth_getLogs block spans, JSON batch array counts, request body sizes, timeouts, and WebSocket subscription totals.',
        'Compute-unit throttling: Weight calls by resource cost (a trace call costs far more than eth_blockNumber) and split public read pools from validator nodes.',
      ],
      callout: {
        tone: 'warning',
        title: 'Localhost Alone Fails Against DNS Rebinding',
        text: 'If a developer opens a malicious page while running a local node on 127.0.0.1:8545, DNS rebinding can trick the browser into same-origin POSTs unless the node enforces Host header allowlists.',
      },
    },
    {
      id: 's23-4',
      title: 'Eclipse Attacks & Peer Table Diversity',
      summary: 'An eclipse attack monopolizes all inbound and outbound connections of a single victim node, isolating its view of the blockchain.',
      points: [
        'Attack impact: An eclipsed victim can be fed stale chains, tricked into double-spends, robbed of mining rewards, or silenced from validator attestations.',
        'Outbound priority: Victims initiate outbound dials themselves; reserve dedicated outbound and persistent anchor slots that inbound attackers cannot fill.',
        'Subnet & ASN bucketing: Bitcoin-style new/tried tables group peers by /16 IPv4 prefix (or AS number via asmap), capping peers per network block.',
        'Eviction & transport diversity: Protect long-lived diverse outbound peers and span IPv4, IPv6, and privacy overlays (Tor/I2P) to survive ISP-level isolation.',
      ],
      code: {
        label: 'Detecting /16 concentration in a node peer table',
        language: 'text',
        snippet: `Total outbound peers: 20
Peers in 198.18.0.0/16: 18 (90%!) -> CRITICAL: Eclipse concentration
Distinct ASNs: 2 (healthy threshold >= 8)
Action: tighten max-peers-per-subnet, rotate anchor peers, inspect NAT`,
      },
    },
    {
      id: 's23-5',
      title: 'Sybil Attacks & Resource-Backed Defense',
      summary: 'Because cryptographic PeerIds are free to generate, P2P networks defend against thousands of fake identities using unforgeable scarce costs.',
      points: [
        'Sybil vs Eclipse: Sybil creates many fake identities across the whole network; Eclipse isolates one specific target node (Sybil often powers an Eclipse).',
        'Proof of Stake: Weighting votes and block production by locked capital plus slashing turns Sybil multiplication into linearly expensive risk.',
        'Proof of Work: Requiring hashpower or crypto puzzles (as in S/Kademlia DHT ID generation) prevents zero-cost identity flooding.',
        'Reputation & colocation scoring: GossipSub v1.1 penalizes peers sharing IP subnets and rewards steady honest message delivery over newcomer spam.',
      ],
      callout: {
        tone: 'tip',
        title: 'Never Count Raw PeerIds as Consensus Votes',
        text: 'One laptop can generate a million valid Ed25519 PeerIds in seconds — consensus, governance, and rate-limiting must bind weight to stake, work, verified credentials, or subnet-bounded reputation.',
      },
    },
  ],
  quiz: [
    {
      id: 'q23-1',
      question: 'How do EIP-4844 Type-3 blob transactions reduce long-term L1 storage bloat for rollups?',
      options: [
        'They disable transaction signatures on L2 blocks',
        'They move all L2 state onto centralized DNS TXT records',
        'They carry 128 KiB DA blobs pruned after ~18 days (~4096 epochs) under a separate blob fee market',
        'They compress historical blocks into permanent OP_RETURN outputs',
      ],
      correctIndex: 2,
      explanation: 'EIP-4844 attaches KZG-committed blobs retained long enough for verification/archival (~4096 epochs) and then pruned, decoupling DA pricing from permanent calldata.',
    },
    {
      id: 'q23-2',
      question: 'How is the Ethereum Engine API (port 8551) between consensus and execution clients meant to be secured?',
      options: [
        'Private interface/loopback binding authenticated with a shared HS256 JWT secret',
        'Public internet exposure with wildcard CORS enabled',
        'Unauthenticated HTTP GET requests',
        'TLS 1.3 0-RTT without authentication headers',
      ],
      correctIndex: 0,
      explanation: 'Port 8551 controls fork choice and payload construction; it must never be publicly exposed and requires JWT authentication on a private link.',
    },
    {
      id: 'q23-3',
      question: 'Why does binding a JSON-RPC server to 127.0.0.1 alone still leave developer machines exposed to browser-based attacks?',
      options: [
        'Loopback sockets automatically forward to port 80',
        'DNS rebinding can bypass same-origin checks if the node ignores Host header validation',
        '127.0.0.1 bypasses eth_sendRawTransaction signature verification',
        'WebSockets skip TCP flow control on localhost',
      ],
      correctIndex: 1,
      explanation: 'A malicious website can rebind its domain DNS record to 127.0.0.1; validating the HTTP Host header blocks unauthorized browser requests.',
    },
    {
      id: 'q23-4',
      question: 'Which defense specifically limits an attacker controlling a single cloud /16 IPv4 subnet from executing an eclipse attack?',
      options: [
        'Increasing JSON-RPC batch size limits',
        'Switching from AES-256-GCM to AES-128-GCM',
        'Enabling debug_* namespaces publicly for monitoring',
        'Subnet/ASN bucketing combined with protected outbound and anchor peer slots',
      ],
      correctIndex: 3,
      explanation: 'Capping peers per /16 or ASN prevents one network block from filling all peer buckets, while protected outbound/anchor connections keep honest paths alive.',
    },
    {
      id: 'q23-5',
      question: 'How does a Sybil attack differ from an Eclipse attack?',
      options: [
        'Sybil only targets TLS 1.3, whereas Eclipse only targets DNS',
        'Sybil uses physical fiber cuts, whereas Eclipse uses SQL injection',
        'Sybil floods the network with many fake identities, whereas Eclipse isolates one target node’s peer connections',
        'There is no difference; both terms describe BGP route leaks',
      ],
      correctIndex: 2,
      explanation: 'Sybil is an identity-multiplication attack across the system; an attacker frequently combines Sybil identities with routing/slot targeting to eclipse a victim node.',
    },
    {
      id: 'q23-6',
      question: 'Which practice protects a public RPC endpoint from denial-of-service caused by unbounded eth_getLogs scans?',
      options: [
        'Allowing unrestricted eth_getLogs across genesis to latest',
        'Compute-unit rate limiting, strict max block-range caps, and separating public reads from validators',
        'Running the validator key unlocked inside the RPC process',
        'Disabling timeouts so slow queries always finish',
      ],
      correctIndex: 1,
      explanation: 'Heavy read queries exhaust disk I/O and CPU; capping block spans, weighting API costs by compute units, and isolating validators keeps consensus unaffected.',
    },
  ],
  challenge: {
    id: 'ch23',
    title: 'Rollup Node Security & Peer-Table Audit',
    scenario: 'A newly deployed L2 archive/validator node suffered slow attestations and suspicious RPC load. Audit the runtime flags and peer diagnostics below to isolate each risk and protocol detail.',
    artifactLabel: 'l2-node-audit.log',
    artifact: `exec_flags:
  --http --http.addr 0.0.0.0 --http.port 8545 --http.api eth,net,debug
  --authrpc.addr 0.0.0.0 --authrpc.port 8551  (missing firewall rule, JWT file readable 0644)

batcher_tx:
  type=0x03 (128 KiB KZG-committed DA blobs, pruned ~4096 epochs)

peer_table:
  inbound=42/50 from 198.18.x.x
  outbound=19/20 from 198.18.0.0/16  (only 1 distinct ASN remaining!)`,
    hint: 'Remove the debug namespace, bind Engine API port 8551 privately with a strict JWT, note the targeted peer-isolation Eclipse attack, and recall EIP-4844 introduced Type-3 blobs.',
    fields: [
      {
        id: 'f1',
        label: 'Dangerous RPC namespace exposed in --http.api',
        placeholder: 'e.g. debug',
        match: ['debug', 'debug_*', 'debug_'],
      },
      {
        id: 'f2',
        label: 'Authenticated Engine API port that must never be public',
        placeholder: 'e.g. 8551',
        match: ['8551'],
      },
      {
        id: 'f3',
        label: 'Targeted attack isolating this single node via 19/20 outbound peers in one /16',
        placeholder: 'e.g. Eclipse',
        match: ['eclipse', 'eclipse attack'],
      },
      {
        id: 'f4',
        label: 'EIP number that introduced pruned Type-3 128 KiB DA blobs',
        placeholder: 'e.g. EIP-4844',
        match: ['4844', 'eip-4844', 'eip4844'],
      },
    ],
  },
};
