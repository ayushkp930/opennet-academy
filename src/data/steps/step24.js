export default {
  number: 24,
  slug: 'step24',
  title: 'Outage Forensics & Master Capstone',
  preset: 'ebpf-xdp',
  hasSubnetCalc: false,
  objectives: [
    'Run structured bottom-up outage triage across L2/L3 routing, MTU/PMTUD, XDP, TLS/PQC, and P2P layers.',
    'Correlate kernel counters, packet captures, BGP/RPKI state, and consensus metrics before applying fixes.',
    'Solve the multi-domain Final Master Capstone across CIDR, MSS, BGP, XDP, ML-KEM, and GossipSub.',
  ],
  slides: [
    {
      id: 's24-1',
      title: 'Layered Outage Forensics Methodology',
      summary: 'High-severity network outages resolve fastest when engineers isolate the exact failing layer before changing configs or restarting daemons.',
      points: [
        'Bottom-up check: L2 ARP/link state → L3 CIDR/routing/BGP/PMTUD → L4 TCP/UDP/NAT/conntrack/QUIC → L7 DNS/TLS/PQC/HTTP → Overlay P2P/consensus.',
        'Capture before reboot: Snapshot counters (ethtool -S, conntrack -S, ss -tin, ip route get) and a bounded pcap so ephemeral evidence survives remediation.',
        'Timestamp correlation: Align UTC logs across edge XDP filters, routers, TLS proxies, and validator nodes to separate root cause from cascading retries.',
        'Change-first bias: Check recent deploys — MTU tweaks, firewall edits, cert rotations, PQC rollouts, and BGP policy pushes explain most sudden breaks.',
      ],
      callout: {
        tone: 'info',
        title: 'Small Packets Pass, Big Packets Hang',
        text: 'That classic symptom immediately narrows triage to Path MTU Discovery black holes, tunnel overhead, or multi-segment TLS/PQC ClientHello inspection bugs.',
      },
    },
    {
      id: 's24-2',
      title: 'Routing Hijacks, RPKI & PMTUD Black Holes',
      summary: 'Longest-prefix match directs traffic blindly unless RPKI validates origins, and blocking ICMP silently breaks Path MTU Discovery.',
      points: [
        'Hijack vs leak: More-specific prefix announcements (/25 overriding /24) win via LPM; RPKI Route Origin Validation (ROV) drops Invalid origins before installation.',
        'PMTUD ICMP types: IPv4 relies on ICMP Type 3 Code 4 (Fragmentation Needed); IPv6 relies on ICMPv6 Type 2 (Packet Too Big).',
        'MSS clamping formula: Set IPv4 TCP MSS ≤ MTU − 40 (20 B IPv4 + 20 B TCP headers) or IPv6 MSS ≤ MTU − 60, accounting for WireGuard/VXLAN/GRE headers.',
        'Verify live paths: Use ip route get and tracepath to detect asymmetric paths and tunnel-induced MTU drops.',
      ],
      code: {
        label: 'Fast L3 path and MTU diagnostic commands',
        language: 'bash',
        snippet: `ip route get 198.51.100.42
tracepath -n 198.51.100.42
tcpdump -ni eth0 'icmp[icmptype] == icmp-unreach and icmp[icmpcode] == 4'`,
        output: `198.51.100.42 via 10.0.0.1 dev wg0 src 10.240.16.5 uid 0
 1?: [LOCALHOST]                      pmtu 1420
 1:  10.0.0.1                                           1.842ms pmtu 1420`,
      },
    },
    {
      id: 's24-3',
      title: 'Kernel Bypass, XDP & Overload Forensics',
      summary: 'eBPF/XDP stops volumetric floods before sk_buff allocation, but one overly broad drop rule can sever BGP, ICMP PTB, or QUIC.',
      points: [
        'Healthy vs harmful XDP_DROP: Dropping spoofed SYN/UDP amplification protects CPU; dropping ICMP Type 3 Code 4, TCP/179 (BGP), or UDP/443 (QUIC) creates self-inflicted outages.',
        'Conntrack exhaustion: Stateful firewalls silently drop new flows once nf_conntrack_count hits nf_conntrack_max — watch insert_failed and drop counters.',
        'Socket bottlenecks: ListenOverflows signals undersized accept queues or stalled workers; ephemeral port depletion hits high-churn outbound NAT/proxies.',
        'Safe remediation: Flip bad XDP rules to XDP_PASS for affected traffic classes while preserving rate-limited flood defenses.',
      ],
      code: {
        label: 'Correlating XDP drop counters and conntrack pressure',
        language: 'bash',
        snippet: `conntrack -S | head -n 2
nstat -az TcpExtListenOverflows TcpExtSyncookiesSent`,
        output: `cpu=0 found=182 invalid=44 insert=9180 insert_failed=0 drop=0
cpu=1 found=211 invalid=39 insert=8912 insert_failed=512 drop=512
TcpExtListenOverflows           0
TcpExtSyncookiesSent            1284`,
      },
    },
    {
      id: 's24-4',
      title: 'TLS 1.3 & Post-Quantum Failure Modes',
      preset: 'tls-mlkem',
      summary: 'Modern encrypted transport incidents stem mostly from chain omissions, clock skew, 0-RTT replay handling, and segmented hybrid PQC hellos.',
      points: [
        'Cert chain & mTLS: Missing intermediates trigger error 20; clock skew breaks validity windows; mTLS gateways reject valid certs if SAN URI allowlists drift.',
        '0-RTT fallout: Retrying non-idempotent POSTs in early data returns HTTP 425 Too Early; clients must replay cleanly after 1-RTT finishes.',
        'Hybrid PQC stalls: X25519MLKEM768 carries 1216 B in ClientHello and 1120 B in ServerHello — legacy middleboxes that parse only the first TCP segment stall handshakes.',
        'QUIC fallback: Blocking UDP/443 forces browsers back to TCP/443 TLS with added latency — detect via Alt-Svc telemetry and firewall drop counters.',
      ],
      callout: {
        tone: 'warning',
        title: 'Never Disable TLS Validation as a Workaround',
        text: 'Setting insecure-skip-verify or reverting permanently to weak ciphers hides root causes and opens active MITM exposure; fix the missing intermediate, middlebox rule, or SAN mapping instead.',
      },
    },
    {
      id: 's24-5',
      title: 'P2P Mesh & Consensus Incident Playbook',
      preset: 'p2p-gossipsub',
      summary: 'When finality halts, separate network-wide partitions from targeted eclipse attacks, GossipSub bandwidth storms, or RPC starvation.',
      points: [
        'Partition vs Eclipse: Wide-scale finality stalls trigger PoS inactivity leaks when > 1/3 stake disconnects; an eclipsed node alone stalls with most peers in one /16 or ASN.',
        'GossipSub distress: Mesh degree falling below D_low spikes IWANT retries; missing IDONTWANT on large blocks/blobs saturates validator uplinks.',
        'RPC isolation: Uncapped eth_getLogs or public debug_* calls starve disk/CPU — shed public load before touching consensus peering.',
        'Postmortem invariants: Ship automated checks — RPKI ROV alerts, synthetic multi-segment PQC probes, ICMP PTB monitors, and peer-table ASN alerts.',
      ],
      callout: {
        tone: 'tip',
        title: 'Stabilize → Verify → Prevent',
        text: 'Restore service with the smallest reversible change, verify cryptographic invariants (chain tip, RPKI, TLS chain, peer diversity), and convert the failure into a continuous regression check.',
      },
    },
  ],
  quiz: [
    {
      id: 'q24-1',
      question: 'Ping and SSH login succeed over a WireGuard tunnel (MTU 1420), but large HTTPS downloads hang after ServerHello. What is the likeliest root cause?',
      options: [
        'A PMTUD black hole caused by blocked ICMP Type 3 Code 4 (or missing TCP MSS clamping)',
        'Shor’s algorithm breaking the tunnel’s Ed25519 keys',
        'DNSSEC failing to sign the reverse PTR record',
        'GossipSub D_high exceeding D_low',
      ],
      correctIndex: 0,
      explanation: 'Small control packets fit inside MTU 1420 while full-sized TLS records require fragmentation or ICMP PTB feedback; clamping MSS to 1380 or allowing ICMP restores flow.',
    },
    {
      id: 'q24-2',
      question: 'An edge router receives both 198.51.100.0/24 (RPKI Valid, AS 64501) and 198.51.100.0/25 (RPKI Invalid, AS 64599). With RPKI ROV disabled, what happens for destination 198.51.100.42?',
      options: [
        'Traffic load-balances equally 50/50 between AS 64501 and AS 64599',
        'The router automatically drops the /25 because it is longer',
        'Traffic is hijacked to AS 64599 because longest-prefix match prefers /25 over /24',
        'BGP terminates the TCP/179 session immediately',
      ],
      correctIndex: 2,
      explanation: 'Without RPKI ROV dropping Invalid origins, BGP forwarding strictly obeys longest-prefix match, sending 198.51.100.42 to the hijacked /25.',
    },
    {
      id: 'q24-3',
      question: 'Which XDP action allows an edge eBPF program to forward valid ICMP Fragmentation Needed packets up to the Linux kernel networking stack?',
      options: [
        'XDP_ABORTED',
        'XDP_PASS',
        'XDP_DROP',
        'XDP_TX',
      ],
      correctIndex: 1,
      explanation: 'XDP_PASS hands the packet to the normal Linux networking stack; XDP_DROP discards it silently and XDP_TX bounces it back out the ingress interface.',
    },
    {
      id: 'q24-4',
      question: 'A Linux edge firewall logs spiking conntrack insert_failed and drop counters during normal traffic growth. Which layer is exhausting capacity?',
      options: [
        'X.509 certificate revocation storage',
        'Kademlia XOR routing k-buckets',
        'BGP AS-path loop detection',
        'L4 stateful connection-tracking table (nf_conntrack_max)',
      ],
      correctIndex: 3,
      explanation: 'When nf_conntrack reaches capacity, new flows increment insert_failed and are silently dropped until entries expire or table limits/bypass rules are tuned.',
    },
    {
      id: 'q24-5',
      question: 'After enabling hybrid X25519MLKEM768, TLS 1.3 handshakes fail selectively behind one legacy enterprise proxy while classical X25519 succeeds. Why?',
      options: [
        'X25519MLKEM768 disables AEAD encryption',
        'Hybrid TLS requires mTLS client certificates by default',
        'The 1216 B hybrid key_share pushes ClientHello across two TCP segments, breaking a single-packet DPI parser',
        'ML-KEM-768 cannot operate over IPv4 networks',
      ],
      correctIndex: 2,
      explanation: 'Hybrid PQC ClientHellos exceed a typical 1460 B TCP MSS; brittle middleboxes that assume an entire ClientHello fits in segment 1 drop or stall the flow.',
    },
    {
      id: 'q24-6',
      question: 'A payment gateway returns HTTP 425 to an edge client that sent a POST inside TLS 1.3 0-RTT early data. What should the client do?',
      options: [
        'Wait for the 1-RTT handshake to complete and retry the POST safely',
        'Resend the same request continuously over 0-RTT with a higher timeout',
        'Strip the TLS layer and retry over HTTP/1.0',
        'Ignore the 425 and treat the payment as finalized',
      ],
      correctIndex: 0,
      explanation: 'HTTP 425 Too Early asks the client to replay the non-idempotent request only after full 1-RTT forward-secret completion.',
    },
    {
      id: 'q24-7',
      question: 'During a severe global WAN split disconnecting 40% of a PoS validator set, how does a Casper FFG-style chain eventually regain finality?',
      options: [
        'By switching automatically to Proof of Work mining',
        'By allowing a single validator to finalize blocks unilaterally',
        'By disabling all slashing rules permanently',
        'Through an inactivity leak that gradually drains offline stake until online validators hold ≥ 2/3 weight',
      ],
      correctIndex: 3,
      explanation: 'With 40% offline, remaining 60% cannot reach the 2/3 quorum; the inactivity leak lowers offline weight over epochs until online nodes recover a 2/3 supermajority.',
    },
    {
      id: 'q24-8',
      question: 'A validator’s outbound bandwidth doubles during large 2 MiB block propagation while 24/26 peers reside inside 192.0.2.0/24. Which two issues are visible?',
      options: [
        'DNS rebinding and missing OCSP stapling',
        'Severe eclipse subnet concentration plus missing GossipSub v1.2 IDONTWANT duplicate suppression',
        'TCP SYN flood and RSA key exhaustion',
        'IPv6 DAD collision and NAT64 translation loop',
      ],
      correctIndex: 1,
      explanation: 'Having 24/26 peers in one /24 signals eclipse risk (fix with subnet/ASN bucketing), while duplicate large-block pushes are cut dramatically by GossipSub v1.2 IDONTWANT.',
    },
  ],
  challenge: {
    id: 'ch24',
    title: 'Final Master Capstone: Global Outage Forensics',
    scenario: 'Resolve a cascading multi-layer outage affecting OpenNet’s edge tunnels, BGP transit, XDP DDoS filter, hybrid PQC TLS gateway, and blockchain validator fleet. Enter all six verified answers directly from the correlated forensics bundle.',
    artifactLabel: 'master-capstone-incident.log',
    artifact: `[1] CIDR Allocation (wg0 validator transit subnet)
    prefix: 10.240.16.0/22   -> compute broadcast address

[2] Tunnel MTU / TCP MSS Clamping (IPv4, 20 B IP + 20 B TCP headers)
    wg0 effective MTU = 1420 bytes -> compute maximum IPv4 TCP MSS

[3] BGP Routing Table (ROV currently DISABLED)
    198.51.100.0/24  origin AS 64501  [RPKI: Valid]
    198.51.100.0/25  origin AS 64599  [RPKI: Invalid]
    target IP: 198.51.100.42  -> which origin AS hijacks traffic via LPM?

[4] eBPF / XDP Edge Filter
    eth_type=0x0800 ip_proto=1 icmp_type=3 icmp_code=4 -> CURRENT: XDP_DROP
    -> replace with which XDP verdict so the kernel stack handles PMTUD?

[5] TLS 1.3 Hybrid PQC Gateway (X25519MLKEM768)
    ClientHello key_share: 1184 B ML-KEM-768 ek + 32 B X25519 = 1216 B
    ServerHello key_share: 1088 B ML-KEM-768 ct + 32 B X25519 = <BYTES>

[6] Validator P2P Consensus Node (GossipSub v1.2)
    mesh_peers=2 (D_low=6, D=8), peer_ips: 24/26 in 192.0.2.0/24
    duplicate 2 MiB block pushes flooding uplink -> which v1.2 control message suppresses them?`,
    hint: '10.240.16.0/22 spans .16.0–.19.255; MSS = MTU − 40; LPM prefers /25; XDP_PASS sends to kernel; ServerHello = 1088 + 32; GossipSub v1.2 added IDONTWANT.',
    fields: [
      {
        id: 'f1',
        label: '[CIDR] Broadcast address of 10.240.16.0/22',
        placeholder: 'e.g. 10.240.19.255',
        match: ['10.240.19.255'],
      },
      {
        id: 'f2',
        label: '[MTU/MSS] Maximum IPv4 TCP MSS for MTU 1420 (20 B IP + 20 B TCP)',
        placeholder: 'e.g. 1380',
        match: ['1380', '1380 bytes', '1380b'],
      },
      {
        id: 'f3',
        label: '[BGP/RPKI] Origin AS hijacking 198.51.100.42 before ROV is enabled',
        placeholder: 'e.g. 64599',
        match: ['64599', 'as64599', 'as 64599'],
      },
      {
        id: 'f4',
        label: '[XDP] Verdict replacing XDP_DROP so ICMP Type 3 Code 4 reaches the kernel',
        placeholder: 'e.g. XDP_PASS',
        match: ['xdp_pass'],
      },
      {
        id: 'f5',
        label: '[TLS-PQC] Total ServerHello X25519MLKEM768 key_share size (bytes)',
        placeholder: 'e.g. 1120',
        match: ['1120', '1120 bytes', '1120b'],
      },
      {
        id: 'f6',
        label: '[GossipSub] v1.2 control message suppressing duplicate large-block pushes',
        placeholder: 'e.g. IDONTWANT',
        match: ['idontwant'],
      },
    ],
  },
};
