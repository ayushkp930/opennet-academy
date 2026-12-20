export default {
  number: 10,
  slug: 'step10',
  title: 'QUIC, HTTP/3 & Connection Migration',
  preset: 'quic-migration',
  hasSubnetCalc: false,
  objectives: [
    'Explain why QUIC (RFC 9000) builds encrypted, reliable transport on UDP port 443.',
    'Compare stream multiplexing and QPACK in HTTP/3 against TCP head-of-line blocking in HTTP/2.',
    'Trace 1-RTT/0-RTT TLS 1.3 integration, Connection ID migration (Wi-Fi → 5G), and PATH_CHALLENGE/RESPONSE validation.',
  ],
  slides: [
    {
      id: 's10-1',
      title: 'Why QUIC Runs on UDP Port 443',
      summary: 'QUIC bypasses middlebox ossification and kernel update lag by implementing encrypted, multiplexed transport over UDP.',
      points: [
        'Middlebox ossification: Legacy firewalls and NATs drop unfamiliar TCP options, freezing TCP evolution; running over UDP/443 passes cleanly through existing internet paths.',
        'User-space velocity: Browsers, CDNs, and apps ship QUIC congestion-control and bug fixes on weekly release cycles instead of waiting years for OS kernel upgrades.',
        'Pervasive header encryption: QUIC encrypts almost every transport field — packet numbers, ACK ranges, stream IDs, and flow control — exposing only flags, Destination CID, and version in short headers.',
        'Built-in reliability & congestion control: QUIC replaces TCP retransmission logic with monotonic packet numbers (eliminating TCP retransmission ambiguity) and pluggable algorithms like CUBIC or BBR.',
        'UDP packet coalescing: Multiple QUIC packets (such as Initial + Handshake) can pack into a single UDP datagram to save round trips during connection setup.',
      ],
      callout: {
        tone: 'info',
        title: 'Why Packet Numbers Never Reuse',
        text: 'Unlike TCP sequence numbers reused on retransmissions, every QUIC packet receives a strictly increasing packet number. Retransmitted data lives inside a new packet, making RTT measurement exact.',
      },
    },
    {
      id: 's10-2',
      title: 'Independent Streams & Eliminating HoL Blocking',
      summary: 'HTTP/3 maps each request to an independent QUIC stream so a single dropped packet only stalls the affected stream.',
      points: [
        'The HTTP/2 flaw: TCP exposes one ordered byte stream; dropping 1% of packets stalls ALL HTTP/2 requests in the kernel socket buffer even when unrelated streams arrived intact.',
        'QUIC stream independence: Each stream tracks its own byte offsets and flow-control credit; losing a frame from stream 4 pauses only stream 4 while streams 0 and 8 deliver immediately to the app.',
        'Bidirectional and unidirectional streams: Client requests travel on bidirectional streams (4n+0), while HTTP/3 control and header-table streams use unidirectional streams.',
        'QPACK (RFC 9204): Replaces HTTP/2 HPACK because dynamic table updates over out-of-order QUIC streams would otherwise reintroduce head-of-line blocking.',
        'Per-stream and connection flow control: Prevents one greedy download from starving the shared connection receive buffer while bounding total memory usage.',
      ],
      code: {
        label: 'HTTP/2 vs HTTP/3 delivery during single-packet loss',
        language: 'text',
        snippet: 'Effect of dropping packet carrying Stream 4 bytes',
        output: `HTTP/2 over TCP:  [Stream 4 LOST] -> TCP holds Streams 4, 8, 12 in OS buffer (all stalled 1 RTT)
HTTP/3 over QUIC: [Stream 4 LOST] -> Stream 4 waits 1 RTT; Streams 8 and 12 deliver immediately!`,
      },
    },
    {
      id: 's10-3',
      title: 'Integrated TLS 1.3: 1-RTT & 0-RTT Handshakes',
      summary: 'QUIC embeds TLS 1.3 directly inside CRYPTO frames so transport negotiation and cryptographic setup finish in one round trip.',
      points: [
        'No double handshake: Classic TCP + TLS 1.3 requires 1 RTT for TCP SYN/SYN-ACK/ACK plus 1 RTT for TLS (2 RTT cold, 3 RTT with TLS 1.2); QUIC combines both into 1 RTT.',
        'CRYPTO frames (RFC 9001): TLS ClientHello, ServerHello, Certificate, and Finished travel inside QUIC CRYPTO frames rather than TLS record headers, cutting framing overhead.',
        '0-RTT early data: Returning clients caching a TLS session ticket and transport parameters can send encrypted HTTP GET requests in the very first flight before ServerHello arrives.',
        '0-RTT replay caution: Early data lacks forward secrecy against immediate replay, so servers MUST restrict 0-RTT to strictly safe, idempotent operations (rejecting payments or mutations).',
        'Anti-amplification & Retry tokens: Before confirming the client IP, servers cap replies at 3× the bytes received (RFC 9000) or issue a stateless Retry token to defeat spoofed UDP reflection DDoS.',
      ],
      code: {
        label: 'Testing HTTP/3 connectivity with curl',
        language: 'bash',
        snippet: 'curl -sSI --http3-only https://opennet.example/',
        output: `HTTP/3 200
alt-svc: h3=":443"; ma=86400
content-type: text/html; charset=utf-8
x-quic-handshake: 1-RTT`,
      },
    },
    {
      id: 's10-4',
      title: 'Connection IDs & Seamless Wi-Fi → 5G Migration',
      summary: 'QUIC identifies sessions by cryptographic Connection IDs rather than IP:port 4-tuples, keeping streams alive across handoffs.',
      preset: 'quic-migration',
      points: [
        'Why TCP drops on handoff: TCP binds every socket to (src IP, src port, dst IP, dst port); walking from office Wi-Fi (192.168.1.9) to 5G (100.64.9.42) breaks the tuple and forces reconnect + TLS re-handshake.',
        'Variable-length CIDs (0–20 bytes): Endpoints negotiate Destination and Source Connection IDs (DCID/SCID) so edge load balancers can route returning 5G packets to the exact same QUIC worker.',
        'Zero-drop NAT rebinding: If a carrier-grade NAT silently remaps a client UDP port mid-session, QUIC updates the peer address without resetting active video or API streams.',
        'Privacy via CID rotation: Rotating to fresh pre-issued NEW_CONNECTION_ID tokens upon switching networks stops passive observers from linking a user across Wi-Fi and cellular IPs.',
        'Server-side routing: Load balancers encode backend worker IDs inside encrypted server CIDs (RFC 9312) so stateless L4 routers preserve affinity after migration.',
      ],
      callout: {
        tone: 'tip',
        title: 'Alt-Svc & HTTPS DNS Records',
        text: 'First visits often discover HTTP/3 via an Alt-Svc: h3=":443" response header or an RFC 9460 HTTPS DNS record advertising alpn="h3", letting subsequent visits race QUIC immediately.',
      },
    },
    {
      id: 's10-5',
      title: 'Path Validation: PATH_CHALLENGE & Operations',
      summary: 'Before trusting a migrated IP address, QUIC verifies reachability with unpredictable challenge frames and resets congestion state.',
      points: [
        'PATH_CHALLENGE / PATH_RESPONSE: When packets arrive from a new source IP:port, the server sends an encrypted PATH_CHALLENGE containing 8 random bytes; the client echoes them back in PATH_RESPONSE.',
        'Preventing spoofed redirection: Path validation blocks off-path attackers from forging a victim IP to redirect a high-bandwidth video stream toward an unsuspecting target (amplification attack).',
        '3× anti-amplification lifted: Until PATH_RESPONSE arrives on the new path, the server sends at most 3× the bytes received on that unvalidated path; once confirmed, full sending rate resumes.',
        'Fresh congestion & RTT state: Because 5G has different bandwidth and RTT than Wi-Fi, endpoints reset the RTT estimator and congestion controller for the new path upon migration.',
        'Operational considerations: Corporate firewalls sometimes drop UDP/443 (forcing TCP HTTP/2 fallback), and high-throughput servers enable Linux UDP GSO/GRO plus eBPF CID routing to match TCP CPU efficiency.',
      ],
      code: {
        label: 'Condensed qlog trace during Wi-Fi → 5G migration',
        language: 'text',
        snippet: 'Event timeline (same session)',
        output: `t=14.202s RX UDP 192.168.1.9:55110 -> :443  DCID=8f3a91c2  STREAM id=4
t=14.310s RX UDP 100.64.9.42:49201 -> :443  DCID=c07b44e1  [rotated CID]
t=14.311s TX UDP :443 -> 100.64.9.42:49201  PATH_CHALLENGE data=7e2a9b10f4c3d801
t=14.342s RX UDP 100.64.9.42:49201 -> :443  PATH_RESPONSE  data=7e2a9b10f4c3d801
t=14.343s INFO path_validated=true anti_amp_lifted=true cc_reset=true`,
      },
    },
  ],
  quiz: [
    {
      id: 'q10-1',
      question: 'Which primary benefit did placing QUIC over UDP port 443 provide compared to extending TCP directly?',
      options: [
        'Bypassing legacy middlebox ossification and allowing rapid user-space evolution',
        'Removing the need for congestion control or retransmission',
        'Eliminating encryption overhead for faster routing',
        'Allowing routers to broadcast HTTP/3 responses to entire subnets',
      ],
      correctIndex: 0,
      explanation: 'Firewalls and NATs often drop unknown TCP options and OS kernels update slowly. Encapsulating encrypted transport over UDP/443 lets QUIC deploy and iterate cleanly in user space.',
    },
    {
      id: 'q10-2',
      question: 'Why does HTTP/3 replace HTTP/2 header compression (HPACK) with QPACK (RFC 9204)?',
      options: [
        'HPACK only supports plain ASCII HTTP/1.1 requests',
        'QPACK compresses UDP packet headers instead of HTTP headers',
        'Dynamic table updates in HPACK assume strict in-order delivery across streams, which would reintroduce head-of-line blocking',
        'QPACK disables header compression for TLS 1.3 compatibility',
      ],
      correctIndex: 2,
      explanation: 'Because QUIC streams can deliver out of order relative to one another, QPACK uses separate unidirectional encoder/decoder streams and optional blocking limits so header compression does not reintroduce HoL blocking.',
    },
    {
      id: 'q10-3',
      question: 'How many round trips (RTTs) does a cold first-time QUIC + TLS 1.3 handshake require before sending application data?',
      options: ['0-RTT', '1-RTT', '2-RTT', '3-RTT'],
      correctIndex: 1,
      explanation: 'Because QUIC integrates TLS 1.3 directly inside its Initial/Handshake CRYPTO frames instead of waiting for a separate TCP 3-way handshake, a cold connection finishes in 1-RTT (0-RTT on resumption).',
    },
    {
      id: 'q10-4',
      question: 'Which security risk makes HTTP servers restrict QUIC 0-RTT early data to safe, idempotent requests like GET?',
      options: [
        'DNS cache poisoning',
        'IPv4 ARP spoofing',
        'Replay attacks against non-idempotent actions',
        'TCP SYN flood amplification',
      ],
      correctIndex: 2,
      explanation: 'An on-path attacker can capture and replay 0-RTT early-data packets before the server completes the full handshake, so state-changing actions like POST payments must wait for 1-RTT.',
    },
    {
      id: 'q10-5',
      question: 'During connection migration from Wi-Fi to 5G, what is the purpose of rotating to a fresh Connection ID (CID) supplied via NEW_CONNECTION_ID?',
      options: [
        'Preventing passive observers from linking the user session across two different IP addresses',
        'Forcing TLS 1.3 to renegotiate a new X.509 certificate',
        'Converting the UDP connection into a TCP fallback stream',
        'Reducing the IPv6 MTU below 1280 bytes',
      ],
      correctIndex: 0,
      explanation: 'If a client kept sending the exact same plaintext CID after switching from Wi-Fi to 5G, eavesdroppers could correlate the two IPs as the same device. Rotating to a fresh CID preserves unlinkability.',
    },
    {
      id: 'q10-6',
      question: 'Before a QUIC server lifts the 3× anti-amplification limit on a newly migrated client IP address, which frame pair must succeed?',
      options: [
        'SYN and SYN-ACK',
        'CONNECTION_CLOSE and DRAIN',
        'NEW_TOKEN and RETIRE_CID',
        'PATH_CHALLENGE and PATH_RESPONSE',
      ],
      correctIndex: 3,
      explanation: 'The server sends an 8-byte unpredictable PATH_CHALLENGE on the new path and waits for the matching PATH_RESPONSE to confirm the client truly owns the new IP before sending unrestricted data.',
    },
  ],
  challenge: {
    id: 'ch10',
    title: 'QUIC Connection Migration Trace Analysis',
    scenario: 'A mobile video client switches mid-playback from Wi-Fi to 5G without dropping frames. Inspect the qlog event excerpt and answer the four protocol checks.',
    artifactLabel: 'qlog Edge Capture (RFC 9000 / 9204)',
    artifact: `t=00.000s ALPN=h3 | HeaderCompression=QPACK | Transport=UDP:443
t=00.021s Handshake Complete: 1-RTT (TLS 1.3 CRYPTO frames)
t=08.500s RX [Wi-Fi 192.0.2.10:53100] DCID=a1b2c3d4 STREAM id=4
t=08.612s RX [5G    198.51.100.77:60211] DCID=f9e8d7c6 (unvalidated path)
t=08.613s TX [Edge -> 198.51.100.77:60211] PATH_CHALLENGE (cap: 3x bytes received)
t=08.641s RX [5G    198.51.100.77:60211] PATH_RESPONSE (match OK -> cap lifted)`,
    hint: 'Note the exact header compression name, the frame sent by the server to verify the new path, the anti-amplification multiplier, and the underlying transport + port.',
    fields: [
      { id: 'f1', label: 'HTTP/3 header compression protocol', placeholder: 'e.g. HPACK or QPACK', match: ['qpack'] },
      { id: 'f2', label: 'Frame echoed by client to validate new path', placeholder: 'e.g. PATH_...', match: ['path_response', 'path response'] },
      { id: 'f3', label: 'Unvalidated path anti-amplification cap factor', placeholder: 'e.g. 3x', match: ['3x', '3', '3×'] },
      { id: 'f4', label: 'Transport protocol and port', placeholder: 'e.g. TCP/443', match: ['udp/443', 'udp 443', 'udp:443'] },
    ],
  },
};
