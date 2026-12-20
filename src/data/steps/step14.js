export default {
  number: 14,
  slug: 'step14',
  title: 'Linux Networking, Wireshark & Forensics',
  preset: 'tcp-handshake',
  hasSubnetCalc: false,
  objectives: [
    'Inspect Linux interfaces, policy routes, neighbors, and socket health with iproute2 and ss.',
    'Capture high-rate packet traces safely using tcpdump ring buffers and Wireshark display filters.',
    'Diagnose TCP retransmissions, ZeroWindow stalls, and Path MTU Discovery blackholes from pcaps.',
  ],
  slides: [
    {
      id: 's14-1',
      title: 'Modern Linux Stack: iproute2 & Namespaces',
      summary: 'Replace legacy net-tools commands with iproute2 to query kernel routes, neighbors, VXLAN links, and isolated network namespaces accurately.',
      points: [
        'Why retire net-tools: ifconfig, route, and arp miss policy routing tables, multiple IPs per NIC, network namespaces, and modern tunnel metadata.',
        'Exact path lookup: ip route get <dst> asks the kernel FIB which egress interface, source IP, and next-hop gateway a real packet will use.',
        'Neighbor cache: ip neigh reveals ARP/NDP states such as REACHABLE, STALE, DELAY, or FAILED for instant L2 reachability checks.',
        'Network namespaces: Linux containers isolate interfaces and route tables via ip netns; virtual Ethernet (veth) pairs patch namespaces to bridges or host routing.',
      ],
      preset: 'tcp-handshake',
      code: {
        label: 'Fast L2/L3 Host Triage with iproute2',
        language: 'bash',
        snippet: `ip -br addr && ip route get 1.1.1.1 && ip neigh show dev eth0`,
        output: `lo    UNKNOWN  127.0.0.1/8 ::1/128
eth0  UP       10.20.4.15/24
1.1.1.1 via 10.20.4.1 dev eth0 src 10.20.4.15 uid 1000
10.20.4.1 lladdr 52:54:00:12:34:56 REACHABLE`,
      },
    },
    {
      id: 's14-2',
      title: 'Socket Forensics with ss',
      summary: 'ss reads kernel inet_diag netlink structs directly to expose live congestion windows, RTT, retransmits, and queue bottlenecks in milliseconds.',
      points: [
        'Speed at scale: ss avoids parsing gigantic /proc/net/tcp text files, staying fast on servers carrying hundreds of thousands of sockets.',
        'Core flags: -t (TCP), -u (UDP), -l (listening), -n (numeric), -p (owning PID/process), -i (internal TCP metrics), and -m (socket memory).',
        'Queue diagnostics: high Recv-Q on a LISTEN socket signals accept-queue overflow (app too slow calling accept() or somaxconn too low); high Send-Q on ESTABLISHED points to receiver throttling or loss.',
        'Per-flow TCP telemetry: -i prints RTT/variance, cwnd, ssthresh, retrans count, bytes_acked, and delivery pacing rate without needing a packet capture.',
      ],
      code: {
        label: 'Inspecting Established HTTPS Sockets',
        language: 'bash',
        snippet: `ss -tinp state established '( dport = :443 )'`,
        output: `Recv-Q Send-Q Local Address:Port Peer Address:Port Process
0      1448   10.20.4.15:54312   198.51.100.40:443 users:(("curl",pid=2190,fd=5))
  cubic wscale:7,7 rto:404 rtt:18.4/2.1 cwnd:10 bytes_sent:1980 retrans:0/3`,
      },
    },
    {
      id: 's14-3',
      title: 'Targeted Capture with tcpdump Ring Buffers',
      summary: 'Combine in-kernel BPF capture filters, numeric output, and rotating ring buffers to record production anomalies without dropping packets or filling disks.',
      points: [
        'Always disable lookups: -nn prevents DNS/port-name pauses that stall capture printing and pollute the network during an outage.',
        'Snapshot length & buffer: -s 96 captures just L2/L3/L4 headers at high packet rates (use -s 0 for full TLS/payload); -B 65536 enlarges the kernel capture ring buffer (64 MiB).',
        'Disk-safe rotation: -C 100 rotates files at 100 MB (decimal MB in tcpdump) and -W 10 retains only the latest 10 files in a bounded ring buffer.',
        'Watch kernel drop counters: tcpdump prints "packets dropped by kernel" on exit; any non-zero value demands tighter BPF filters or a larger -B buffer.',
      ],
      code: {
        label: 'Rotating Header Capture for SYNs & RSTs',
        language: 'bash',
        snippet: `tcpdump -i eth0 -nn -s 96 -B 65536 -C 100 -W 10 \\
  -w /var/tmp/edge.pcap \\
  'tcp port 443 and (tcp[tcpflags] & (tcp-rst|tcp-syn) != 0)'`,
        output: `tcpdump: listening on eth0, link-type EN10MB (Ethernet), snapshot length 96 bytes
4812 packets captured
0 packets dropped by kernel`,
      },
      callout: {
        tone: 'tip',
        title: 'Filter Before Userspace',
        text: 'BPF capture filters compile to bytecode executed before frames leave the kernel, discarding irrelevant traffic cheaply during 10 Gbps+ captures.',
      },
    },
    {
      id: 's14-4',
      title: 'Wireshark Display Filters & Stream Analysis',
      summary: 'Wireshark pairs post-capture display filters with Expert Information and tcptrace graphs to turn massive pcaps into exact timeline evidence.',
      points: [
        'Capture vs display syntax: BPF capture filters run pre-capture (e.g., port 443); Wireshark display filters run post-capture with rich field operators (e.g., tcp.port == 443 && !tls.alert_message).',
        'High-signal TCP filters: tcp.analysis.retransmission, tcp.analysis.fast_retransmission, tcp.analysis.zero_window, tcp.analysis.window_full, and tcp.flags.reset == 1.',
        'Protocol & handshake filters: tls.handshake.type == 1 isolates ClientHellos; dns.flags.rcode != 0 surfaces NXDOMAIN or SERVFAIL spikes immediately.',
        'Time-Sequence (tcptrace) graph: plots bytes sent over time alongside ACK progression, making flat horizontal stalls, RTO gaps, and window clamping jump off the screen.',
      ],
      code: {
        label: 'Essential Wireshark Display Filter Cheat Sheet',
        language: 'text',
        snippet: `tcp.analysis.retransmission      # All retransmitted segments
tcp.analysis.zero_window         # Receiver advertised win=0
tcp.analysis.duplicate_ack       # Signals out-of-order or lost segment
ip.frag_offset > 0 || icmp.type == 3 && icmp.code == 4
tls.handshake.type == 1 || tls.alert_message`,
        output: 'Save frequently used troubleshooting filters as Wireshark filter buttons for instant triage.',
      },
    },
    {
      id: 's14-5',
      title: 'Retransmissions, Zero Window & PMTUD Blackholes',
      summary: 'Distinguishing loss, receiver stalls, and Path MTU blackholes prevents blaming the network for app bottlenecks or blaming apps for dropped ICMP messages.',
      points: [
        'Fast retransmit vs RTO: 3 duplicate ACKs trigger a fast retransmit (isolated loss with healthy flow); RTO silence stalls the flow for 200 ms+ with exponential backoff.',
        'TCP ZeroWindow (win=0): proves the receiving host app stopped draining its socket buffer (GC pause, blocked DB, CPU saturation) — the wire is usually healthy.',
        'PMTUD blackhole: small SYNs and HTTP requests pass, but full-sized DF=1 packets vanish when an intermediate tunnel (e.g., 1400-byte IPsec/GRE MTU) drops them and firewalls block ICMPv4 Type 3 Code 4 (Fragmentation Needed) or ICMPv6 Type 2.',
        'MSS clamping fix: set TCP MSS on tunnel edges to Path MTU - 40 (IPv4) or Path MTU - 60 (IPv6) during the SYN handshake so endpoints never emit oversized segments.',
      ],
      code: {
        label: 'Clamping TCP MSS Automatically via nftables',
        language: 'bash',
        snippet: `nft add rule inet filter forward tcp flags syn \\
  tcp option maxseg size set rt mtu`,
        output: 'Dynamically rewrites SYN MSS to the egress route MTU (e.g., 1400 - 40 = 1360 bytes for IPv4).',
      },
      callout: {
        tone: 'warning',
        title: 'Do Not Be Fooled by TSO/GSO',
        text: 'Local outbound pcaps on Linux frequently show 14 KB to 64 KB TCP "packets" before the NIC splits them via TSO/GSO offload. Capture on an external tap or disable offload briefly before claiming MTU violations.',
      },
    },
  ],
  quiz: [
    {
      id: 'q14-1',
      question: 'Why do Linux engineers prefer ss -tinp over netstat -tnp on busy production hosts?',
      options: [
        'ss reads kernel inet_diag netlink sockets directly and exposes internal TCP metrics like cwnd, RTT, and retransmits.',
        'netstat only works on IPv4 loopback sockets.',
        'ss automatically fixes packet loss by increasing socket buffers.',
        'netstat requires Wireshark GUI dependencies to run.',
      ],
      correctIndex: 0,
      explanation: 'ss queries kernel netlink directly rather than scanning text in /proc/net/tcp, making it dramatically faster and able to show rich per-socket TCP telemetry.',
    },
    {
      id: 'q14-2',
      question: 'What does running tcpdump with -C 100 -W 10 -w /var/tmp/cap.pcap achieve?',
      options: [
        'Captures exactly 100 packets across 10 CPU cores.',
        'Compresses packets by 100% and waits 10 seconds before starting.',
        'Limits capture speed to 100 Mbps across 10 interfaces.',
        'Creates a rotating ring buffer of up to 10 files, rotating every ~100 MB to prevent filling the disk.',
      ],
      correctIndex: 3,
      explanation: '-C sets the max file size in millions of bytes (10^6 B) before rotating, and -W limits the total count of rotated files in the ring buffer.',
    },
    {
      id: 'q14-3',
      question: 'Which statement accurately contrasts Wireshark capture filters and display filters?',
      options: [
        'Capture filters use tcp.port == 443; display filters use port 443.',
        'Capture filters use BPF syntax pre-capture to discard frames early; display filters use richer Wireshark expressions post-capture.',
        'Display filters run inside the NIC driver before sk_buff allocation.',
        'They share identical syntax and always drop unmatched frames permanently.',
      ],
      correctIndex: 1,
      explanation: 'BPF capture filters (e.g., tcp port 443) filter packets before saving; display filters (e.g., tcp.port == 443) filter what is displayed without deleting packets.',
    },
    {
      id: 'q14-4',
      question: 'A packet capture shows repeated TCP ZeroWindow frames (win=0) sent from the backend API server before transfers freeze. What is the likeliest root cause?',
      options: [
        'The intermediate switch port negotiated 100 Mbps half-duplex.',
        'A BGP route leak redirected return packets to another ISP.',
        'The backend application is stalled or overloaded and is not draining its TCP socket receive buffer.',
        'DNS TTL expired mid-connection.',
      ],
      correctIndex: 2,
      explanation: 'A zero advertised receive window means the kernel receive buffer is full because the local application stopped reading data from the socket.',
    },
    {
      id: 'q14-5',
      question: 'An IPv4 HTTPS handshake succeeds across a VPN tunnel, yet the connection hangs when transferring the large ServerHello certificate chain. Which ICMP message is typically being dropped?',
      options: [
        'ICMPv4 Type 3, Code 4 (Fragmentation Needed and DF was Set)',
        'ICMPv4 Type 8, Code 0 (Echo Request)',
        'ICMPv4 Type 11, Code 0 (Time Exceeded)',
        'ICMPv4 Type 5, Code 1 (Redirect for Host)',
      ],
      correctIndex: 0,
      explanation: 'Blocking ICMPv4 Type 3 Code 4 prevents the sender from learning the smaller tunnel MTU and lowering packet sizes, creating a classic PMTUD blackhole.',
    },
    {
      id: 'q14-6',
      question: 'While capturing outbound traffic directly on a Linux server with a 1500-byte MTU, you see 15,000-byte TCP frames leaving eth0. What explains this?',
      options: [
        'The peer negotiated Jumbo Frames over the public internet automatically.',
        'tcpdump is concatenating 10 failed ARP requests together.',
        'IPv4 fragmentation silently ran in reverse.',
        'NIC offload (TSO/GSO) passes oversized super-packets through the stack for the hardware NIC to segment on egress.',
      ],
      correctIndex: 3,
      explanation: 'With TCP/Generic Segmentation Offload enabled, pcap taps see pre-segmentation frames larger than MTU before the NIC breaks them into <=1500-byte wire frames.',
    },
  ],
  challenge: {
    id: 'ch14',
    title: 'Forensics on a Frozen HTTPS API',
    scenario: 'Clients connect over an IPsec GRE tunnel (path MTU 1400 bytes) and complete the TCP 3-way handshake, then stall indefinitely waiting on the TLS certificate. Analyze the trace summary and answer the three forensic questions.',
    artifactLabel: 'edge-tap.pcap Summary',
    artifact: `0.000s  10.20.4.15:54312 -> 198.51.100.40:443  TCP [SYN] Seq=0 Win=64240 MSS=1460
0.022s  198.51.100.40:443 -> 10.20.4.15:54312  TCP [SYN,ACK] Seq=0 Ack=1 Win=65160 MSS=1460
0.023s  10.20.4.15:54312 -> 198.51.100.40:443  TCP [ACK] Seq=1 Ack=1 Win=64240
0.024s  10.20.4.15:54312 -> 198.51.100.40:443  TLSv1.3 Client Hello (Len=512, DF=1)
0.048s  198.51.100.40:443 -> 10.20.4.15:54312  TLSv1.3 Server Hello, Cert (Len=1448, DF=1)
0.252s  198.51.100.40:443 -> 10.20.4.15:54312  [TCP Retransmission] Len=1448, DF=1
0.660s  198.51.100.40:443 -> 10.20.4.15:54312  [TCP Retransmission] Len=1448, DF=1
Note: Intermediate IPsec GRE tunnel path MTU = 1400 bytes; ICMPv4 Fragmentation Needed ACL-dropped.`,
    hint: 'Use the exact Wireshark display filter for retransmissions, write the ICMPv4 Fragmentation Needed type/code as 3/4, and subtract 40 bytes (20 IPv4 + 20 TCP) from the 1400-byte MTU for MSS.',
    fields: [
      {
        id: 'f1',
        label: 'Wireshark display filter to isolate TCP retransmissions',
        placeholder: 'e.g., tcp.analysis.retransmission',
        match: ['tcp.analysis.retransmission'],
      },
      {
        id: 'f2',
        label: 'ICMPv4 Type/Code dropped in this PMTUD blackhole (format: T/C)',
        placeholder: 'e.g., 3/4',
        match: ['3/4', '3,4', '3 4', 'type 3 code 4'],
      },
      {
        id: 'f3',
        label: 'IPv4 TCP MSS clamp value (bytes) for a 1400-byte path MTU',
        placeholder: 'e.g., 1360',
        match: ['1360'],
      },
    ],
  },
};
