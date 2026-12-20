export default {
  number: 6,
  slug: 'step06',
  title: 'Transport Layer: TCP vs UDP',
  preset: 'tcp-handshake',
  hasSubnetCalc: false,
  objectives: [
    'Contrast TCP reliable ordered byte streams with UDP connectionless datagrams and header overhead.',
    'Trace TCP 3-way handshake, sequence/acknowledgment progression, 4-way FIN teardown, RST aborts, and TIME_WAIT.',
    'Distinguish flow control (rwnd) from congestion control (cwnd) and identify head-of-line blocking.',
  ],
  slides: [
    {
      id: 's06-1',
      title: 'TCP vs UDP Design Trade-offs',
      summary: 'TCP trades setup latency and header overhead for guaranteed ordered delivery, while UDP offers bare-bones speed for apps that handle loss themselves.',
      points: [
        'TCP (IP Protocol 6): Connection-oriented, ordered, reliable byte stream with flow and congestion control. Header is 20 bytes minimum (up to 60 bytes with options like MSS, SACK, Window Scale, Timestamps).',
        'UDP (IP Protocol 17): Connectionless, best-effort datagrams preserving message boundaries with no handshake or retransmits. Fixed 8-byte header only.',
        'Classic TCP workloads: HTTP/1.1, HTTP/2, SSH, SMTP, PostgreSQL/MySQL, and file transfers where every byte must arrive intact and in order.',
        'Classic UDP workloads: DNS queries, DHCP, NTP, real-time VoIP/WebRTC, online game ticks, WireGuard tunnels, and QUIC / HTTP/3.',
      ],
    },
    {
      id: 's06-2',
      title: 'TCP Handshake, Flags & Teardown',
      summary: 'Before application data moves, TCP synchronizes random Initial Sequence Numbers in 1 RTT using SYN, SYN-ACK, and ACK.',
      points: [
        '3-Way Handshake: Client sends SYN (seq=x), Server responds SYN-ACK (seq=y, ack=x+1), Client completes with ACK (seq=x+1, ack=y+1). Connection is now ESTABLISHED.',
        'Core flags: SYN (sync ISN), ACK (acknowledgment valid), PSH (deliver buffered bytes promptly), FIN (graceful close), RST (immediate abort / closed port), URG (legacy urgent pointer).',
        '4-Way Graceful Close: Each side closes its half independently with FIN and ACK because TCP is full-duplex. The active closer pauses in TIME_WAIT (2×MSL) to absorb stale delayed packets.',
        'RST abort: Sent immediately when no process listens on the target port or when a stateful firewall drops an orphaned flow.',
      ],
      preset: 'tcp-handshake',
      code: {
        label: 'TCP handshake and first payload bytes in tcpdump',
        language: 'bash',
        snippet: 'tcpdump -nn -S -i eth0 tcp port 443',
        output: `10.10.2.5.54321 > 93.184.216.34.443: Flags [S], seq 1000, win 64240, options [mss 1460,sackOK,wscale 7], length 0
93.184.216.34.443 > 10.10.2.5.54321: Flags [S.], seq 5000, ack 1001, win 65160, options [mss 1460,sackOK,wscale 7], length 0
10.10.2.5.54321 > 93.184.216.34.443: Flags [.], ack 5001, win 502, length 0
10.10.2.5.54321 > 93.184.216.34.443: Flags [P.], seq 1001:1121, ack 5001, win 502, length 120
93.184.216.34.443 > 10.10.2.5.54321: Flags [.], ack 1121, win 510, length 0`,
      },
    },
    {
      id: 's06-3',
      title: 'Sequence Numbers, ACKs & Recovery',
      summary: 'TCP tracks every single byte with sequence numbers and recovers dropped segments using cumulative ACKs, SACK, Fast Retransmit, and RTO timers.',
      points: [
        'Byte-stream counting: Each payload byte increments Seq by 1; SYN and FIN flags each consume 1 phantom sequence number so their delivery is acknowledged.',
        'Cumulative ACK: ack=1121 promises the receiver has assembled every byte contiguously through 1120 and expects 1121 next.',
        'Fast Retransmit: Receiving 3 duplicate ACKs for the same missing byte signals packet loss while later segments still arrive, triggering immediate resend without waiting for timeout.',
        'RTO & SACK: If traffic stops entirely, the Retransmission Timeout (RTO) fires with exponential backoff. Selective ACK (SACK) options list out-of-order ranges already received so senders avoid duplicating intact packets.',
      ],
    },
    {
      id: 's06-4',
      title: 'Flow Control (rwnd) vs Congestion Control (cwnd)',
      summary: 'A TCP sender limits unacknowledged bytes in flight to min(rwnd, cwnd), protecting both the receiver buffer and shared Internet bottlenecks.',
      points: [
        'Flow Control (rwnd): The receiver advertises free socket buffer space on every packet. Window Scale (RFC 7323) multiplies the 16-bit header field (max 65,535 B) so fast, long-distance links stay saturated.',
        'Congestion Control (cwnd): The sender estimates safe network capacity using Slow Start (exponential growth), Congestion Avoidance (linear probe), and multiplicative backoff on loss (CUBIC) or bottleneck pacing (BBR).',
        'Zero Window stall: When an overloaded application stops reading its socket, rwnd drops to 0 and the sender pauses, sending periodic probes until space clears.',
      ],
      callout: {
        tone: 'info',
        title: 'Bandwidth-Delay Product (BDP)',
        text: 'To fill a 1 Gbps link with 40 ms RTT, you need BDP = 1,000,000,000 × 0.040 / 8 = 5 MB of data in flight — impossible without TCP Window Scaling.',
      },
    },
    {
      id: 's06-5',
      title: 'UDP Internals & Head-of-Line Blocking',
      summary: 'UDP adds just 8 bytes of port/length/checksum metadata, which lets modern protocols like QUIC bypass TCP head-of-line blocking.',
      points: [
        'UDP 8-byte header: Source Port (2B), Destination Port (2B), Length (2B), and Checksum (2B). Zero connection state lives in the OS kernel.',
        'TCP Head-of-Line (HoL) blocking: Because TCP guarantees strict single-stream byte order, one lost packet stalls delivery of every subsequent byte — even unrelated HTTP/2 streams multiplexed on the same socket.',
        'Modern evolution: QUIC (HTTP/3) runs atop UDP/443 with built-in TLS 1.3 encryption, independent stream ordering, and connection migration across Wi-Fi to 5G.',
        'Inspecting sockets: Run ss -tulnp on Linux to list every active TCP (-t) and UDP (-u) listening socket (-l) with numeric ports (-n) and owning process (-p).',
      ],
    },
  ],
  quiz: [
    {
      id: 'q06-1',
      question: 'In a TCP 3-way handshake, the client sends SYN seq=4200 and the server replies SYN-ACK seq=9000, ack=4201. What Seq and Ack should the client send in the final ACK?',
      options: ['seq=4200, ack=9000', 'seq=4201, ack=9000', 'seq=4201, ack=9001', 'seq=9001, ack=4201'],
      correctIndex: 2,
      explanation: 'Each SYN consumes 1 sequence number: client advances to seq=4201 and acknowledges the server SYN with ack=9000 + 1 = 9001.',
    },
    {
      id: 'q06-2',
      question: 'What is the fixed header size of a UDP datagram compared with the minimum header size of a TCP segment (no options)?',
      options: ['UDP: 8 bytes, TCP: 20 bytes', 'UDP: 12 bytes, TCP: 24 bytes', 'UDP: 20 bytes, TCP: 40 bytes', 'UDP: 4 bytes, TCP: 16 bytes'],
      correctIndex: 0,
      explanation: 'UDP contains only four 16-bit fields (8 bytes total), while TCP requires at least 20 bytes before optional extensions.',
    },
    {
      id: 'q06-3',
      question: 'Which TCP mechanism prevents a fast sender from overflowing a slow receiver application socket buffer?',
      options: ['BGP AS_PATH prepending', 'TCP Fast Open', 'Slow Start cwnd doubling', 'Flow control via the receiver advertised window (rwnd)'],
      correctIndex: 3,
      explanation: 'The receiver advertises free buffer capacity in rwnd. The sender caps unacknowledged flight data at min(rwnd, cwnd).',
    },
    {
      id: 'q06-4',
      question: 'How many duplicate ACKs arriving consecutively typically trigger TCP Fast Retransmit before waiting for the full RTO timer?',
      options: ['1 duplicate ACK', '3 duplicate ACKs', '8 duplicate ACKs', '16 duplicate ACKs'],
      correctIndex: 1,
      explanation: 'Three duplicate ACKs indicate a dropped segment while subsequent packets are still reaching the receiver, prompting immediate retransmission.',
    },
    {
      id: 'q06-5',
      question: 'Why does the host that sends the first FIN pause briefly in the TIME_WAIT state after finishing a TCP close?',
      options: [
        'To absorb delayed duplicate packets and allow resending the final ACK if lost',
        'To reserve the destination IP in the local ARP cache for 24 hours',
        'To keep encrypting future UDP packets with the same key',
        'To wait for DNS TTL expiration before releasing the socket',
      ],
      correctIndex: 0,
      explanation: 'Holding the 4-tuple for 2×MSL guarantees stray packets from the closed session cannot corrupt a brand-new connection reusing the same ports.',
    },
    {
      id: 'q06-6',
      question: 'When one lost packet pauses delivery of unrelated HTTP/2 streams sharing a single TCP connection, what is that bottleneck called?',
      options: ['Split-horizon routing', 'Bufferbloat echo', 'MAC flapping', 'Head-of-Line (HoL) blocking'],
      correctIndex: 3,
      explanation: 'TCP enforces a single strictly ordered byte stream, so every multiplexed stream waits behind one missing segment until retransmitted.',
    },
  ],
  challenge: {
    id: 'ch06',
    title: 'TCP Sequence & Window Forensics',
    scenario: 'Analyze the trimmed TCP packet trace and window stats below to compute the final handshake ACK, the post-payload cumulative ACK, the allowed flight ceiling, and the closed-port abort flag.',
    artifactLabel: 'tcp-trace.log',
    artifact: `Packet 1: 10.1.0.5:51000 -> 198.51.100.20:443  Flags [SYN]     seq=2500
Packet 2: 198.51.100.20:443 -> 10.1.0.5:51000  Flags [SYN,ACK] seq=8100 ack=2501
Packet 3: 10.1.0.5:51000 -> 198.51.100.20:443  Flags [ACK]     seq=2501 ack=????
Packet 4: 10.1.0.5:51000 -> 198.51.100.20:443  Flags [PSH,ACK] seq=2501:2851 length=350
Packet 5: 198.51.100.20:443 -> 10.1.0.5:51000  Flags [ACK]     ack=????

Window State: Receiver rwnd = 32768 bytes, Sender cwnd = 16384 bytes`,
    hint: 'SYN consumes 1 seq number (8100 -> 8101). After 350 bytes starting at 2501, next expected byte is 2501 + 350. Max bytes in flight = min(rwnd, cwnd).',
    fields: [
      { id: 'f1', label: 'Packet 3 ack value acknowledging server SYN', placeholder: 'number', match: ['8101'] },
      { id: 'f2', label: 'Packet 5 cumulative ack after 350-byte payload', placeholder: 'number', match: ['2851'] },
      { id: 'f3', label: 'Max unacknowledged bytes allowed in flight', placeholder: 'number', match: ['16384', '16384 bytes'] },
      { id: 'f4', label: 'TCP flag sent to immediately abort a connection', placeholder: '3-letter flag', match: ['RST', 'rst', 'Rst'] },
    ],
  },
};
