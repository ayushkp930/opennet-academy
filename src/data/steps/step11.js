export default {
  number: 11,
  slug: 'step11',
  title: 'WAN, VPNs (IPsec, WireGuard) & SD-WAN',
  preset: 'nat-translation',
  hasSubnetCalc: false,
  objectives: [
    'Contrast legacy WAN/MPLS circuits with broadband-driven SD-WAN underlay and overlay architectures.',
    'Trace IPsec IKEv2 negotiation, ESP encapsulation, and NAT-Traversal over UDP port 4500.',
    'Explain WireGuard cryptography (ChaCha20-Poly1305 / Noise) and Cryptokey routing via AllowedIPs.',
  ],
  slides: [
    {
      id: 's11-1',
      title: 'WAN Evolution: Leased Lines, MPLS & Cloud Shift',
      summary: 'Enterprises migrated from private point-to-point circuits and MPLS backhauling toward direct internet and encrypted overlays.',
      points: [
        'Leased lines & Metro Ethernet: Dedicated private links (historical T1/E1/SONET, modern Metro-E) offer guaranteed bandwidth and latency at high monthly cost per megabit.',
        'MPLS L3VPN: Carriers insert a 32-bit MPLS shim label between L2 and L3 headers and isolate customers inside VRFs across CE, PE, and P routers with strict SLA classes.',
        'The trombone bottleneck: When SaaS apps (Microsoft 365, GitHub, cloud APIs) replaced internal data centers, backhauling branch traffic over MPLS to a central HQ firewall added latency and cost.',
        'Modern transport mix: Sites pair inexpensive Direct Internet Access (DIA) fiber with LTE/5G wireless failover and encrypt traffic end-to-end across public networks using VPNs or SD-WAN.',
        'Overlay independence: Running encrypted tunnels decouples corporate routing policy from whichever physical ISP carries the bits.',
      ],
      callout: {
        tone: 'info',
        title: 'MPLS Is Not Encrypted by Default',
        text: 'MPLS VRFs provide logical traffic separation between enterprise customers inside the carrier core, not cryptographic confidentiality. Sensitive traffic over MPLS still requires TLS or IPsec.',
      },
    },
    {
      id: 's11-2',
      title: 'IPsec Architecture: IKEv2, ESP & NAT-T (UDP 4500)',
      summary: 'IPsec pairs IKEv2 key exchange with ESP packet encryption, wrapping ESP inside UDP/4500 to survive NAT devices.',
      preset: 'nat-translation',
      points: [
        'IKEv2 control plane (UDP 500, RFC 7296): Authenticates peers using certificates or PSKs, runs Diffie-Hellman key exchange, and installs symmetric IKE SAs plus Child SAs.',
        'ESP vs AH data plane: ESP (IP protocol 50) provides encryption, integrity, and anti-replay; AH (IP protocol 51) authenticates outer IP headers without encryption and breaks behind NAT.',
        'Tunnel vs Transport mode: Tunnel mode wraps the entire original IP packet inside a new outer IP header (site-to-site gateways); Transport mode encrypts only the payload (host-to-host).',
        'NAT-Traversal (NAT-T, UDP 4500, RFC 3948): When IKEv2 detects a NAT on path, both peers shift IKE and encapsulate ESP packets inside UDP port 4500 with periodic keepalives.',
        'MTU & MSS clamping: ESP, outer IP, and UDP/4500 headers add ~50–73 bytes of overhead; operators clamp TCP MSS (commonly 1360–1400 bytes) to avoid silent fragmentation blackholes.',
      ],
      code: {
        label: 'Inspecting IPsec IKEv2 / NAT-T tunnel ports and state',
        language: 'bash',
        snippet: 'swanctl --list-sas',
        output: `hq-branch: #4, ESTABLISHED, IKEv2, local=203.0.113.5[4500] remote=198.51.100.9[4500]
  aes256gcm16/prfsha384/ecp256  |  NAT-T: active (UDP 4500)
  child-net: INSTALLED, TUNNEL, ESP in UDP SPIs: c8a14021_i 7d9f2b14_o
  local 10.10.0.0/16  ===  remote 10.20.0.0/16`,
      },
    },
    {
      id: 's11-3',
      title: 'WireGuard: Modern Crypto & Minimalist Design',
      summary: 'WireGuard slashes VPN complexity to a tiny kernel module built around fixed modern primitives and a 1-RTT Noise handshake.',
      points: [
        'Minimal attack surface: Roughly 4,000 lines of Linux kernel code (compared to tens/hundreds of thousands in legacy IPsec stacks), simplifying auditing and delivering high throughput.',
        'Opinionated cipher suite (no negotiation): X25519 (Curve25519 ECDH), ChaCha20-Poly1305 AEAD, BLAKE2s hashing, SipHash24 hash-table keying, and HKDF — zero legacy ciphers or downgrade attacks.',
        'Noise_IKpsk2 handshake: Completes mutual authentication and forward-secret key establishment in 1 RTT over a single UDP port (commonly 51820), plus optional pre-shared key for post-quantum defense.',
        'Stealthy silence: Unauthenticated or malformed packets receive zero response, preventing port scanners from even detecting a running WireGuard endpoint.',
        'Stateless roaming: Peers track the most recent cryptographically verified source IP:port, allowing laptops and phones to roam across Wi-Fi and 5G smoothly.',
      ],
      callout: {
        tone: 'tip',
        title: 'Why No Cipher Negotiation Matters',
        text: 'Cipher agility in legacy VPNs invited decades of misconfiguration (3DES, SHA-1, weak DH groups). WireGuard versions protocol revisions cleanly via explicit format updates rather than runtime negotiation.',
      },
    },
    {
      id: 's11-4',
      title: 'WireGuard Cryptokey Routing & Mesh Overlays',
      summary: 'A single AllowedIPs table simultaneously governs outbound destination routing and inbound source-IP access control.',
      points: [
        'AllowedIPs dual meaning: Outbound packets match the longest-prefix AllowedIPs entry to pick the peer public key; inbound decrypted packets are dropped unless their source IP fits that peer AllowedIPs.',
        'Zero separate ACL drift: Cryptokey routing binds cryptographic identity directly to permitted IP prefixes, eliminating mismatches between route tables and firewall filters.',
        'NAT keepalives: Setting PersistentKeepalive = 25 sends periodic empty authenticated packets so home/office NAT mappings stay open for inbound peer traffic.',
        'Full-tunnel vs split-tunnel: AllowedIPs = 0.0.0.0/0, ::/0 routes all traffic through the VPN; listing only 10.20.0.0/16 creates a split tunnel preserving local internet egress.',
        'Mesh orchestration: Platforms like Tailscale and NetBird layer SSO identity, key distribution, MagicDNS, STUN/ICE NAT hole punching, and DERP fallback relays atop WireGuard data planes.',
      ],
      code: {
        label: 'WireGuard interface and peer Cryptokey routing config',
        language: 'ini',
        snippet: '/etc/wireguard/wg0.conf',
        output: `[Interface]
Address = 10.88.0.2/24
ListenPort = 51820
PrivateKey = <client-private-key>

[Peer]
PublicKey = <hub-public-key>
Endpoint = 203.0.113.20:51820
AllowedIPs = 10.88.0.0/24, 10.20.0.0/16
PersistentKeepalive = 25`,
      },
    },
    {
      id: 's11-5',
      title: 'SD-WAN: Underlay vs Overlay & App-Aware Steering',
      summary: 'SD-WAN automates encrypted overlays across multiple physical circuits, steering apps dynamically by live packet loss and jitter.',
      points: [
        'Underlay vs overlay: The underlay comprises raw physical links (MPLS, broadband DIA, 5G); the overlay builds encrypted IPsec, WireGuard, or GENEVE tunnels riding over all links simultaneously.',
        'Plane separation: Management plane pushes declarative templates, control plane distributes routes/keys (like BGP/OMP), and edge devices forward packets strictly in the data plane.',
        'Dynamic path steering (App-Aware Routing): Edges measure live RTT, jitter, and loss via BFD probes — keeping VoIP on the lowest-jitter circuit while pushing bulk backups onto cheap broadband.',
        'Local Internet Breakout (LIBO): Trusted SaaS traffic (for example video calls) exits straight to the internet from the branch edge instead of hairpinning through HQ.',
        'Resilient failover: If fiber degrades from 0% to 4% packet loss, SD-WAN shifts active sessions to 5G sub-second without waiting for manual BGP tuning.',
      ],
      callout: {
        tone: 'warning',
        title: 'Monitor Underlay MTU Overhead',
        text: 'SD-WAN overlays combine tunnel encryption plus optional tracking headers. Always verify end-to-end PMTUD or clamp TCP MSS across both DIA and 5G underlays so failover never triggers MTU blackholes.',
      },
    },
  ],
  quiz: [
    {
      id: 'q11-1',
      question: 'When an IPsec peer detects a NAT device along the path during IKEv2 negotiation, which protocol and port encapsulate ESP traffic?',
      options: ['AH protocol 51', 'UDP port 4500', 'TCP port 500', 'UDP port 51820'],
      correctIndex: 1,
      explanation: 'NAT-Traversal (NAT-T, RFC 3948) wraps ESP inside UDP port 4500 so NAT routers can rewrite outer IP/port headers cleanly and maintain translation state.',
    },
    {
      id: 'q11-2',
      question: 'Which IP protocol number is assigned directly to IPsec Encapsulating Security Payload (ESP) when NAT-T is not in use?',
      options: ['47', '50', '51', '58'],
      correctIndex: 1,
      explanation: 'IP protocol 50 is ESP, 51 is AH, 47 is GRE, and 58 is ICMPv6.',
    },
    {
      id: 'q11-3',
      question: 'Which symmetric AEAD cipher does WireGuard strictly use for packet encryption and authentication?',
      options: ['AES-128-CBC + HMAC-SHA1', '3DES-CBC', 'ChaCha20-Poly1305', 'Blowfish-GCM'],
      correctIndex: 2,
      explanation: 'WireGuard uses an opinionated modern suite with no runtime cipher negotiation: ChaCha20-Poly1305 for AEAD, X25519 for ECDH, BLAKE2s for hashing, and HKDF for key derivation.',
    },
    {
      id: 'q11-4',
      question: 'In WireGuard Cryptokey routing, what happens when a packet arrives decrypted from Peer A with a source IP NOT listed in Peer A AllowedIPs?',
      options: [
        'It is forwarded anyway if a static kernel route exists',
        'It is silently dropped as unauthorized for that peer key',
        'It triggers an IKEv2 Child SA renegotiation',
        'It is reflected back to Peer A via ICMP Redirect',
      ],
      correctIndex: 1,
      explanation: 'AllowedIPs acts as both the outbound routing selector and an inbound source-IP access filter tied cryptographically to the peer public key; mismatches are dropped.',
    },
    {
      id: 'q11-5',
      question: 'Why does IPsec Authentication Header (AH, protocol 51) generally fail across NAT gateways?',
      options: [
        'AH hashes outer IP header fields (such as source IP) that NAT must rewrite',
        'AH encrypts the destination port so routers cannot forward packets',
        'AH only operates inside IPv6 link-local segments',
        'AH requires BGP routing between home routers and ISPs',
      ],
      correctIndex: 0,
      explanation: 'AH computes integrity over immutable fields plus outer IP addresses; when a NAT modifies the source IP address, the AH integrity check fails and the receiver drops the packet.',
    },
    {
      id: 'q11-6',
      question: 'In SD-WAN terminology, what distinguishes the underlay from the overlay?',
      options: [
        'Underlay is the GUI dashboard; overlay is the BGP route table',
        'Underlay is Wi-Fi 7; overlay is DNSSEC',
        'Underlay is the physical ISP/MPLS/5G transport; overlay is the encrypted virtual tunnel fabric riding on top',
        'Underlay runs over UDP 4500; overlay runs over raw fiber without IP headers',
      ],
      correctIndex: 2,
      explanation: 'Physical circuits (MPLS, DIA fiber, LTE/5G) form the underlay, while encrypted tunnels (IPsec, WireGuard, GENEVE) form the software-steered overlay fabric.',
    },
  ],
  challenge: {
    id: 'ch11',
    title: 'Dual-VPN Gateway Configuration Audit',
    scenario: 'Your branch uses IPsec (behind carrier NAT) for a legacy partner and WireGuard for cloud access. Audit the summary below and confirm each exact protocol parameter.',
    artifactLabel: 'Branch VPN Status Summary',
    artifact: `[Tunnel 1 - Partner IPsec]
  Control: IKEv2 (UDP/500) -> NAT detected -> Switched to NAT-T
  Data:    ESP (IP proto 50) encapsulated in UDP for NAT traversal
  Mode:    Tunnel | TCP MSS clamped to 1360 bytes

[Tunnel 2 - Cloud WireGuard]
  Interface: wg0 | UDP/51820 | Handshake: Noise_IKpsk2 (X25519)
  PeerAllowed: 10.200.0.0/16, 172.16.40.0/24
  AEAD: ChaCha20-Poly1305 | Keepalive: 25s`,
    hint: 'Recall the IPsec NAT-T UDP port, IP protocol number for ESP, WireGuard AEAD cipher name, and the WireGuard directive that combines routing with source-IP filtering.',
    fields: [
      { id: 'f1', label: 'IPsec NAT-T UDP port', placeholder: 'e.g. 500 or 4500', regex: '^4500$' },
      { id: 'f2', label: 'Raw ESP IP protocol number', placeholder: 'e.g. 50', regex: '^50$' },
      { id: 'f3', label: 'WireGuard AEAD cipher name', placeholder: 'e.g. ChaCha20-Poly1305', match: ['chacha20-poly1305', 'chacha20poly1305'] },
      { id: 'f4', label: 'WireGuard config directive for Cryptokey routing', placeholder: 'e.g. AllowedIPs', match: ['allowedips', 'allowed ips'] },
    ],
  },
};
