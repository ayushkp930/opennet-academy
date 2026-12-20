export default {
  number: 21,
  slug: 'step21',
  title: 'Distributed Systems & Consensus',
  preset: 'p2p-gossipsub',
  hasSubnetCalc: false,
  objectives: [
    'Apply CAP, PACELC, and FLP impossibility to real WAN consensus tradeoffs.',
    'Calculate CFT/BFT quorum bounds and compare PoW probabilistic finality against PoS slashing.',
    'Contrast PBFT O(n²) all-to-all voting with HotStuff O(n) leader-aggregated Quorum Certificates.',
  ],
  slides: [
    {
      id: 's21-1',
      title: 'CAP & PACELC Tradeoffs',
      summary: 'Real networks partition, forcing every replicated state machine to choose explicitly between consistency, availability, and latency.',
      points: [
        'CAP under partition: When a network split (P) isolates replicas, a system picks linearizable Consistency (C, reject minority writes) or Availability (A, risk divergence).',
        'No CA over WAN: Dropping P is impossible on wide-area links; every distributed system is effectively CP or AP when links break.',
        'PACELC refinement: If Partitioned, trade A vs C; Else (healthy network), trade Latency (L) vs Consistency (C).',
        'Real mappings: DynamoDB/Cassandra defaults lean PA/EL for speed; Raft, Spanner, and BFT blockchains choose PC/EC for single-truth state.',
      ],
      callout: {
        tone: 'info',
        title: 'Safety vs Liveness View',
        text: 'Distributed consensus uses the same split: CP systems prioritize safety (never finalize two conflicting blocks), temporarily halting liveness until a quorum reconnects.',
      },
    },
    {
      id: 's21-2',
      title: 'FLP Impossibility & Partial Synchrony',
      summary: 'In a purely asynchronous network, no deterministic consensus protocol can guarantee termination if even one node can crash.',
      points: [
        'FLP theorem (1985): Without an upper bound on message delay, a very slow honest node is indistinguishable from a crashed node.',
        'Escape 1 — Partial synchrony: Assume an unknown Global Stabilization Time (GST) after which messages arrive within bound Δ; safety holds always, liveness after GST.',
        'Escape 2 — Randomization: Probabilistic leader selection or common-coin protocols (or PoW mining races) terminate with probability 1.',
        'Escape 3 — Timeouts & failure detectors: Practical protocols use exponential backoff view changes to unstick stalled leaders.',
      ],
      callout: {
        tone: 'warning',
        title: 'Never Trade Safety for Aggressive Timeouts',
        text: 'Shortening election timeouts below WAN tail latency causes needless leader churn — consensus slows to a crawl, yet double-commit bugs would be far worse if safety checks were relaxed.',
      },
    },
    {
      id: 's21-3',
      title: 'Fault Models & Quorum Intersection',
      summary: 'Tolerating malicious Byzantine nodes requires n ≥ 3f + 1 participants so any two quorums share at least one honest voter.',
      points: [
        'Crash Fault Tolerance (CFT): Nodes obey the protocol or stop silently (Raft/Paxos) — requires n ≥ 2f + 1, surviving under 50% crashes.',
        'Byzantine Fault Tolerance (BFT): Faulty nodes may lie, equivocate, or send conflicting votes to different peers — requires n ≥ 3f + 1, surviving under 1/3 faulty.',
        'Intersection math: Two quorums of size 2f + 1 inside 3f + 1 nodes overlap by at least f + 1 nodes; since at most f are Byzantine, at least 1 honest node prevents conflicts.',
        'Why 3f + 1 handles async delays: Up to f honest messages may arrive late while f Byzantine nodes stay silent, so honest progress still reaches 2f + 1.',
      ],
      code: {
        label: 'BFT quorum thresholds (n = 3f + 1, quorum = 2f + 1)',
        language: 'text',
        snippet: `Max Byzantine (f) | Min Validators (n) | Quorum (2f+1) | Min Overlap (f+1)
------------------+--------------------+---------------+------------------
f = 1             | n = 4              | 3             | 2 (>=1 honest)
f = 3             | n = 10             | 7             | 4 (>=1 honest)
f = 33            | n = 100            | 67            | 34 (>=1 honest)`,
      },
    },
    {
      id: 's21-4',
      title: 'PoW vs PoS, Finality & Slashing',
      summary: 'Permissionless chains replace fixed validator lists with scarce resources — hashpower for probabilistic PoW or staked capital for accountable PoS finality.',
      points: [
        'PoW probabilistic finality: Heaviest cumulative work wins; reorg odds shrink exponentially with depth (e.g., 6 blocks on Bitcoin), exposed to 51% hashpower and selfish mining.',
        'PoS deterministic finality: Protocols like Casper FFG finalize checkpoints once ≥ 2/3 of staked validator weight attests across consecutive epochs.',
        'Accountable slashing: Reverting a finalized PoS block requires provable double-voting or surround-voting, burning at least 1/3 of total staked weight.',
        'Inactivity leak: If > 1/3 of validators go offline during a severe partition, offline stake gradually drains until online nodes regain a 2/3 finalizing supermajority.',
      ],
      callout: {
        tone: 'tip',
        title: 'Economic Finality Turns Attacks Into Evidence',
        text: 'Unlike anonymous PoW reorgs, BFT PoS signatures create cryptographic fraud proofs — attackers lose the exact stake they used to equivocate.',
      },
    },
    {
      id: 's21-5',
      title: 'PBFT O(n²) vs HotStuff Linear BFT',
      summary: 'Aggregating votes through a leader with threshold signatures slashes BFT communication complexity from quadratic broadcasts to linear star flows.',
      points: [
        'Classic PBFT phases: Pre-Prepare is O(n), followed by all-to-all Prepare O(n²) and Commit O(n²) broadcasts — roughly n(n − 1) directed messages per round.',
        'PBFT bottleneck: Naive view-change recovery hits O(n³), limiting practical deployments to dozens of replicas.',
        'HotStuff star topology: Validators send votes to the leader, which aggregates 2f + 1 votes into one constant-size Quorum Certificate (QC) via threshold/BLS signatures.',
        'Linearity & chaining: Pipelining blocks across Prepare → Pre-Commit → Commit → Decide gives O(n) normal-case and view-change complexity with optimistic responsiveness (runs at real delay δ, not worst-case Δ).',
      ],
      code: {
        label: 'Directed message scaling per round (excluding self-sends)',
        language: 'text',
        snippet: `Validators (n) | PBFT Prepare O(n²) | HotStuff Vote+QC O(n)
---------------+--------------------+----------------------
n = 10         |      90 messages   |     18 messages
n = 50         |    2450 messages   |     98 messages
n = 200        |   39800 messages   |    398 messages`,
      },
    },
  ],
  quiz: [
    {
      id: 'q21-1',
      question: 'According to PACELC, what tradeoff does a replicated database face when the network is healthy with NO partitions?',
      options: [
        'Latency vs Consistency',
        'Availability vs Partition tolerance',
        'Throughput vs Encryption',
        'Finality vs Bandwidth',
      ],
      correctIndex: 0,
      explanation: 'PACELC states: if Partitioned (P), trade A vs C; Else (E), during normal operation, trade Latency (L) vs Consistency (C).',
    },
    {
      id: 'q21-2',
      question: 'What core barrier does the FLP impossibility result prove for asynchronous distributed systems?',
      options: [
        'Byzantine nodes can always forge SHA-256 hashes',
        'Leader-based protocols cannot use TCP connections',
        'No deterministic consensus protocol guarantees both safety and liveness if even one process can crash',
        'Quorum sizes must exceed 90% of nodes to tolerate packet loss',
      ],
      correctIndex: 2,
      explanation: 'In pure asynchrony you cannot distinguish a dead node from an arbitrarily delayed one, so deterministic protocols relax asynchrony (partial synchrony) or use randomization.',
    },
    {
      id: 'q21-3',
      question: 'Why does Byzantine Fault Tolerance require n ≥ 3f + 1 nodes instead of 2f + 1?',
      options: [
        'TCP requires three packets per handshake',
        'Hash chains consume one extra validator per epoch',
        'Only one-third of nodes may verify digital signatures',
        'Up to f nodes may be silent while f Byzantine nodes equivocate, requiring quorum overlap of f + 1 to include at least one honest node',
      ],
      correctIndex: 3,
      explanation: 'Two quorums of 2f + 1 within 3f + 1 total nodes overlap by f + 1 nodes — guaranteeing at least one honest participant regardless of which f nodes act maliciously.',
    },
    {
      id: 'q21-4',
      question: 'In a PoS protocol with Casper FFG-style BFT finality, what happens if an attacker tries to finalize two conflicting blocks?',
      options: [
        'Mining difficulty resets automatically to zero',
        'At least 1/3 of total staked weight must equivocate and gets cryptographically slashed',
        'DNSSEC rolls back the chain to the genesis block',
        'All honest nodes are ejected via inactivity leak immediately',
      ],
      correctIndex: 1,
      explanation: 'Because each finalized checkpoint needs ≥ 2/3 stake weight, two conflicting finalized blocks overlap by ≥ 1/3 of total stake — producing slashable double-vote or surround-vote proofs.',
    },
    {
      id: 'q21-5',
      question: 'How does HotStuff reduce PBFT’s O(n²) all-to-all voting overhead down to O(n)?',
      options: [
        'By disabling signatures on Prepare messages',
        'By shrinking quorum thresholds below 50% of validators',
        'By routing votes through the leader and aggregating them into a Quorum Certificate (QC)',
        'By running consensus inside a single datacenter rack',
      ],
      correctIndex: 2,
      explanation: 'HotStuff uses a star topology plus threshold/aggregated signatures so the leader broadcasts one QC back to n replicas instead of every replica broadcasting to every other replica.',
    },
    {
      id: 'q21-6',
      question: 'A Raft cluster (CFT) has 5 nodes. How many simultaneous node crashes can it survive while still electing a leader and committing writes?',
      options: [
        '2 crashes (needs 3 nodes alive)',
        '1 crash (needs 4 nodes alive)',
        '3 crashes (needs 2 nodes alive)',
        '4 crashes (needs 1 node alive)',
      ],
      correctIndex: 0,
      explanation: 'Raft is CFT with n ≥ 2f + 1: with n = 5, f = 2 crashes are tolerated because 3 remaining nodes still form a majority quorum.',
    },
  ],
  challenge: {
    id: 'ch21',
    title: 'BFT Quorum & Message Complexity Sizing',
    scenario: 'You are designing a permissioned BFT validator cluster that must tolerate f = 4 simultaneous Byzantine validators. Compute the minimum validator set, quorum threshold, single-phase PBFT broadcast load, and PoS slashing fraction.',
    artifactLabel: 'bft-design-spec.txt',
    artifact: `Fault tolerance target: f = 4 Byzantine nodes
Model: Partial synchrony, BFT safety (n = 3f + 1)
Quorum size: q = 2f + 1
PBFT Prepare phase: every node sends to all (n - 1) other nodes (exclude self-sends)
PoS finality safety bound: minimum fraction of total stake slashed to revert a finalized block`,
    hint: 'Plug f = 4 into 3f + 1 and 2f + 1. For PBFT Prepare excluding self-sends, compute n × (n − 1). Two 2/3 quorums intersect by 1/3.',
    fields: [
      {
        id: 'f1',
        label: 'Minimum total validators (n = 3f + 1)',
        placeholder: 'e.g. 13',
        match: ['13'],
      },
      {
        id: 'f2',
        label: 'Required quorum size (2f + 1)',
        placeholder: 'e.g. 9',
        match: ['9'],
      },
      {
        id: 'f3',
        label: 'Directed messages in PBFT Prepare phase (excluding self: n × (n − 1))',
        placeholder: 'e.g. 156',
        match: ['156'],
      },
      {
        id: 'f4',
        label: 'Minimum fraction of total PoS stake slashed to revert finality',
        placeholder: 'e.g. 1/3',
        match: ['1/3', 'one-third', 'one third', '33.3%', '33%'],
      },
    ],
  },
};
