export default {
  number: 26,
  slug: 'step26',
  title: 'Transport Internals: CUBIC, BBR, SACK & Bufferbloat',
  preset: 'tcp-handshake',
  hasSubnetCalc: false,
  objectives: [
    'Contrast loss-based TCP CUBIC sawtooth dynamics with model-based BBR pacing using BtlBw and RTprop.',
    'Decode TCP SACK scoreboards, prevent PMTUD black holes caused by blocked ICMP 3/4, and calculate tunnel MSS clamps.',
    'Diagnose bufferbloat inside oversized tail-drop queues and apply fq_codel or CAKE Active Queue Management.',
  ],
  slides: [
    {
      id: 's26-1',
      title: 'Loss-Based Congestion Control: TCP CUBIC',
      summary: 'TCP CUBIC (RFC 9438) replaces Reno’s slow linear recovery with a cubic time-based window curve, yet still treats packet loss as its primary congestion signal.',
      points: [
        'Why Reno failed on fast WANs: Halving cwnd on loss and growing by 1 MSS per RTT takes minutes to reclaim a 10 Gbps high-RTT path; CUBIC scales as a cubic function of elapsed time t since the last drop, achieving RTT-fairness.',
        'Concave-plateau-convex sawtooth: On packet loss, CUBIC cuts cwnd by β = 0.7 (a 30% reduction), climbs rapidly back toward the pre-loss window W_max, flattens near equilibrium, then probes convexly upward for free capacity.',
        'Queue-filling side effect: Because CUBIC only backs off when a packet drops, it drives bottleneck buffers completely full before reacting — inflating standing latency for every other flow sharing the link.',
        'Wireless false positives: Random RF bit errors drop frames without real queue buildup, tricking CUBIC into throttling throughput unnecessarily.',
      ],
      preset: 'tcp-handshake',
      code: {
        label: 'Inspecting active TCP congestion control and live cwnd metrics',
        language: 'bash',
        snippet: `sysctl net.ipv4.tcp_congestion_control
ss -tin dst 198.51.100.10`,
        output: `net.ipv4.tcp_congestion_control = cubic
ESTAB 0 0 10.0.1.15:52144 198.51.100.10:443
     cubic wscale:7,7 rto:242 rtt:41.8/2.1 mss:1448 pmtu:1500
     cwnd:84 ssthresh:62 bytes_acked:1842100 retrans:0/4
     pacing_rate 23.2Mbps delivery_rate 18.4Mbps`,
      },
    },
    {
      id: 's26-2',
      title: 'Model-Based Pacing: TCP BBR (BtlBw & RTprop)',
      summary: 'BBR estimates bottleneck bandwidth and minimum propagation delay directly so it can pace packets near the Bandwidth-Delay Product without filling queues.',
      points: [
        'Kleinrock optimum: Maximum throughput and minimum queuing delay occur simultaneously when inflight data equals the Bandwidth-Delay Product (BDP = BtlBw × RTprop), leaving the bottleneck pipe full but the queue nearly empty.',
        'Two tracked pipe metrics: BtlBw captures the highest windowed delivery rate recently measured; RTprop tracks the minimum observed round-trip time across a rolling window to strip out transient queuing noise.',
        'Four state machine phases: STARTUP (exponential ramp to discover BtlBw), DRAIN (sheds startup queue), PROBE_BW (steady paced cruise with periodic 1.25× / 0.75× gain probes in BBRv1), and PROBE_RTT (drops inflight to 4 packets for ~200 ms to refresh RTprop).',
        'Coexistence evolution: BBR dramatically outperforms CUBIC on lossy cellular and deep-buffered WANs; BBRv2/v3 add explicit ECN and packet-loss reactions so BBR does not starve CUBIC flows inside shallow buffers.',
      ],
      callout: {
        tone: 'tip',
        title: 'Size Socket Buffers to Match BDP',
        text: 'Even perfect CUBIC or BBR stalls if Linux TCP buffer caps sit below BDP. Example: a 400 Mbps link with 50 ms RTT holds BDP = (400,000,000 × 0.05) / 8 = 2,500,000 bytes (2.5 MB decimal) of data in flight.',
      },
    },
    {
      id: 's26-3',
      title: 'Selective Acknowledgments (SACK) & Loss Recovery',
      summary: 'TCP SACK (RFC 2018) reports exact non-contiguous byte ranges buffered by the receiver so the sender retransmits only true holes rather than whole windows.',
      points: [
        'Cumulative ACK bottleneck: Standard TCP ACKs only name the highest contiguous byte received — multiple drops inside one RTT cause duplicate ACKs that recover slowly, one lost segment per round trip.',
        'SACK scoreboard format: Negotiated with sack_perm during SYN/SYN-ACK, TCP Option Kind 5 carries up to 4 (left_edge, right_edge) byte blocks — or at most 3 blocks when 12-byte TCP Timestamps share the 40-byte option budget.',
        'Targeted gap repair: The sender tracks received out-of-order ranges in a scoreboard and retransmits strictly the missing gaps between cumulative ACK and each SACK block.',
        'RACK-TLP in modern Linux (RFC 8985): Time-based loss detection (RACK) plus Tail Loss Probes (TLP) outperform rigid 3-DupACK thresholds under minor packet reordering and avoid costly Retransmission Timeout (RTO) stalls.',
      ],
      code: {
        label: 'Reading SACK blocks on a lossy TCP stream (MSS = 1460 bytes)',
        language: 'text',
        snippet: 'tcpdump -ni eth0 "tcp[tcpflags] & tcp-ack != 0"',
        output: `12:04:11.008 IP 198.51.100.10.443 > 10.0.1.15.52144:
  Flags [.], ack 1001, win 502,
  options [nop,nop,sack 2 {2461:3921}{5381:6841}], length 0

  # Contiguous received: up to byte 1000
  # Gap 1 missing      : 1001:2461  (1460 B) -> retransmit now
  # Buffered OK (SACK) : 2461:3921  (1460 B)
  # Gap 2 missing      : 3921:5381  (1460 B) -> retransmit now
  # Buffered OK (SACK) : 5381:6841  (1460 B)`,
      },
    },
    {
      id: 's26-4',
      title: 'PMTUD, ICMP 3/4 Black Holes & MSS Clamping',
      summary: 'Tunnel headers shrink effective path MTU, and dropping ICMP Fragmentation Needed packets creates silent black holes where small packets pass but bulk transfers hang.',
      points: [
        'DF=1 discovery loop: IPv4 hosts set Don’t Fragment (DF=1). When a tunnel router (WireGuard 1420, VXLAN 1450, GRE 1476) cannot fit a packet, it discards it and replies ICMP Type 3 Code 4 (Fragmentation Needed) carrying the Next-Hop MTU.',
        'IPv6 never fragments in transit: Routers unconditionally send ICMPv6 Type 2 (Packet Too Big) whenever a packet exceeds egress MTU; blocking ICMPv6 Type 2 breaks IPv6 completely for large TLS and HTTP payloads.',
        'TCP MSS clamping formula: Rewrite SYN MSS at the tunnel edge to avoid oversized segments entirely — IPv4 MSS = Path MTU − 40 (20 B IPv4 + 20 B TCP); IPv6 MSS = Path MTU − 60 (40 B IPv6 + 20 B TCP).',
        'PLPMTUD fallback (RFC 8899): QUIC and modern TCP optionally probe packet sizes end-to-end at the transport layer so discovery succeeds even across broken networks that filter ICMP.',
      ],
      code: {
        label: 'Clamping MSS dynamically and verifying ICMP 3/4 traffic',
        language: 'bash',
        snippet: `nft add rule inet filter forward oifname "wg0" tcp flags syn tcp option maxseg size set rt mtu
tcpdump -ni eth0 'icmp[icmptype] == 3 and icmp[icmpcode] == 4'`,
        output: `12:08:44.112 IP 10.0.0.1 > 10.0.1.15: ICMP 198.51.100.10 unreachable - need to frag (mtu 1420)`,
      },
      callout: {
        tone: 'warning',
        title: 'Classic Signature: SSH Works, HTTPS Hangs',
        text: 'Interactive SSH frames and TCP SYN packets stay well below 1420 bytes and succeed immediately, while large TLS certificates and file downloads hit the tunnel ceiling and stall forever if ICMP 3/4 or ICMPv6 Type 2 is dropped.',
      },
    },
    {
      id: 's26-5',
      title: 'Bufferbloat, Tail-Drop & fq_codel / CAKE AQM',
      summary: 'Oversized FIFO buffers trap interactive packets behind bulk uploads for hundreds of milliseconds; modern AQM keeps queues shallow and isolates flows fairly.',
      points: [
        'Bufferbloat anatomy: Legacy modems and switches allocate megabytes of drop-tail FIFO RAM. Loss-based TCP (CUBIC) fills 100% of that queue before experiencing a drop, driving RTT from 10 ms to 800+ ms under load.',
        'Tail-drop penalties: Dropping packets only at 100% queue capacity causes global synchronization, massive jitter, and starvation of tiny DNS, VoIP, and ACK packets trapped behind 1500-byte upload bursts.',
        'fq_codel (RFC 8290): Pairs stochastic Fair Queuing (separating sparse interactive flows from heavy bulk flows into distinct sub-queues) with CoDel, which monitors minimum sojourn delay (target 5 ms, interval 100 ms) and drops/ECN-marks early.',
        'CAKE (Common Applications Kept Enhanced): Enhances fq_codel for WAN edges with built-in bandwidth shaping, DOCSIS/PPPoE framing overhead accounting, per-host LAN isolation, and optional ACK filtering.',
      ],
      code: {
        label: 'Shaping an edge uplink with CAKE at ~95% of line rate',
        language: 'bash',
        snippet: `tc qdisc replace dev eth0 root cake bandwidth 95mbit docsis diffserv4
tc -s qdisc show dev eth0`,
        output: `qdisc cake 8001: root refcnt 2 bandwidth 95Mbit diffserv4 triple-isolate rtt 100ms
 Sent 48192040 bytes 41890 pkt (dropped 18, overlimits 9412 requeues 0)
 backlog 0b 0p requeues 0`,
      },
      callout: {
        tone: 'info',
        title: 'Move the Bottleneck Queue Into Your Router',
        text: 'Shape CAKE or fq_codel slightly below (90–95%) the ISP’s measured rate so backpressure triggers inside your smart AQM device instead of buffering blindly inside an unmanaged upstream modem.',
      },
    },
  ],
  quiz: [
    {
      id: 'q26-1',
      question: 'How does TCP CUBIC respond when it detects a packet drop during congestion avoidance?',
      options: [
        'It doubles cwnd immediately to recover lost time',
        'It cuts cwnd multiplicatively by β = 0.7 and follows a cubic time curve back toward W_max',
        'It drops inflight strictly to 4 packets for 200 ms',
        'It permanently disables TCP SACK for the remainder of the flow',
      ],
      correctIndex: 1,
      explanation: 'CUBIC scales back to 70% of cwnd (β = 0.7) on loss — gentler than Reno’s 50% — then ramps rapidly, plateaus near W_max, and probes upward convexly as a function of elapsed time.',
    },
    {
      id: 'q26-2',
      question: 'Why does TCP BBR periodically enter the PROBE_RTT phase and drop inflight data to 4 packets for ~200 ms?',
      options: [
        'To reset the TCP sequence number back to zero',
        'To trigger an ICMP Fragmentation Needed packet from upstream routers',
        'To force BGP routers to pick a lower MED path',
        'To drain any standing queue along the path so it can re-measure true minimum propagation RTT (RTprop)',
      ],
      correctIndex: 3,
      explanation: 'Queues inflate measured RTT above propagation delay; briefly throttling inflight packets empties queues so BBR observes an accurate RTprop baseline for its BDP model.',
    },
    {
      id: 'q26-3',
      question: 'When TCP Timestamps (12 B) are enabled alongside SACK inside the 40-byte TCP options header, how many SACK blocks fit in one segment, and what do they convey?',
      options: [
        'Up to 3 contiguous byte ranges already buffered out-of-order so the sender only retransmits true missing gaps',
        'Up to 16 dropped packet sequence numbers encoded as SHA-256 hashes',
        'Exactly 1 block specifying the receiver’s maximum link bandwidth',
        'Up to 8 blocks carrying encrypted TLS session tickets',
      ],
      correctIndex: 0,
      explanation: 'Each SACK block takes 8 bytes plus 2 bytes header/padding (Kind 5 + Len); with 12-byte timestamps consuming space inside the 40-byte option limit, at most 3 blocks (24 + 2 + 12 = 38 B) fit per packet.',
    },
    {
      id: 'q26-4',
      question: 'Which pair of ICMP error types must firewalls allow so Path MTU Discovery functions cleanly on dual-stack networks?',
      options: [
        'IPv4 Type 8 Code 0 and IPv6 Type 128',
        'IPv4 Type 11 Code 0 and IPv6 Type 135',
        'IPv4 Type 3 Code 4 (Fragmentation Needed) and IPv6 Type 2 (Packet Too Big)',
        'IPv4 Type 5 Code 1 and IPv6 Type 134',
      ],
      correctIndex: 2,
      explanation: 'IPv4 relies on ICMP Type 3 Code 4 (Fragmentation Needed) and IPv6 relies on ICMPv6 Type 2 (Packet Too Big) to report constrained next-hop MTUs back to senders.',
    },
    {
      id: 'q26-5',
      question: 'An IPv4 host routes over a VXLAN overlay whose outer overhead (50 B) leaves an inner Path MTU of 1450 bytes. What maximum IPv4 TCP MSS should be clamped on SYN packets?',
      options: [
        '1450 bytes',
        '1430 bytes',
        '1390 bytes',
        '1410 bytes',
      ],
      correctIndex: 3,
      explanation: 'For IPv4 TCP with standard headers (20 B IPv4 + 20 B TCP = 40 B), maximum MSS equals Path MTU − 40: 1450 − 40 = 1410 bytes.',
    },
    {
      id: 'q26-6',
      question: 'Why does fq_codel eliminate bufferbloat latency spikes far better than a large FIFO tail-drop queue?',
      options: [
        'It doubles the ISP circuit’s physical optical bandwidth dynamically',
        'It separates sparse interactive flows from bulk flows via fair queuing and drops/ECN-marks packets early based on sojourn time',
        'It converts all TCP traffic into unacknowledged UDP streams',
        'It blocks all uploads larger than 100 KB automatically',
      ],
      correctIndex: 1,
      explanation: 'Fair queuing lets small DNS/VoIP/SSH packets bypass bulky downloads, while CoDel actively keeps standing queue delay near its 5 ms target via early drop or ECN marking.',
    },
  ],
  challenge: {
    id: 'ch26',
    title: 'Transport Performance & MTU Black-Hole Forensics',
    scenario: 'Analyze the WAN path profile, packet capture SACK scoreboard, IPv6 tunnel parameters, firewall drop rule, and router queue dump to recover the five exact diagnostic values.',
    artifactLabel: 'transport-debug.log',
    artifact: `[1] BDP Sizing (decimal MB, where 1 MB = 1,000,000 bytes)
    Link BtlBw = 800 Mbps, true RTprop = 50 ms
    Formula: BDP (bytes) = (bps × RTT_seconds) / 8

[2] TCP SACK Capture (MSS = 1460 bytes)
    ack 1001, options [nop,nop,sack 2 {2461:3921}{5381:6841}]
    -> First missing byte range between ack 1001 and first SACK block

[3] IPv6 Tunnel MSS Clamping (40 B IPv6 + 20 B TCP headers)
    tunnel effective MTU = 1440 bytes -> compute maximum IPv6 TCP MSS

[4] IPv4 PMTUD Firewall Drop
    Blocked message: ICMPv4 Fragmentation Needed
    -> Enter numeric type/code (format: T/C)

[5] Edge Router Queue Replacement
    Current: large pfifo_fast tail-drop queue (850 ms bloat under upload)
    -> Linux AQM qdisc adding per-host isolation, DOCSIS overhead math, and shaping`,
    hint: '800e6 × 0.05 / 8 = 5,000,000 bytes (5 MB); first gap runs 1001:2461; IPv6 MSS = MTU − 60; Fragmentation Needed is ICMP 3/4; WAN-edge shaping AQM is CAKE.',
    fields: [
      {
        id: 'f1',
        label: '[BDP] Pipe capacity in decimal MB (800 Mbps × 50 ms)',
        placeholder: 'e.g. 2.5',
        match: ['5', '5 mb', '5mb', '5.0', '5000000', '5,000,000'],
      },
      {
        id: 'f2',
        label: '[SACK] First missing byte range (start:end)',
        placeholder: 'e.g. 500:1960',
        match: ['1001:2461', '1001-2461'],
      },
      {
        id: 'f3',
        label: '[PMTUD] Maximum IPv6 TCP MSS for MTU 1440',
        placeholder: 'e.g. 1400',
        match: ['1380', '1380 bytes', '1380b'],
      },
      {
        id: 'f4',
        label: '[ICMPv4] Type/Code for Fragmentation Needed',
        placeholder: 'e.g. 3/4',
        match: ['3/4', 'type 3 code 4', 'type 3, code 4', '3,4', '3 4'],
      },
      {
        id: 'f5',
        label: '[AQM] Linux shaping qdisc built for WAN edge bufferbloat',
        placeholder: 'e.g. cake',
        match: ['cake', 'sch_cake'],
      },
    ],
  },
};
