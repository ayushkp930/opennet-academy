export default {
  number: 7,
  slug: 'step07',
  title: 'Ports, Sockets, DNS, DHCP & HTTP/HTTPS',
  preset: 'dns-lookup',
  hasSubnetCalc: false,
  objectives: [
    'Distinguish IANA port ranges, sockets, and 5-tuple demultiplexing on a host.',
    'Trace DHCP DORA lease acquisition and recursive DNS resolution including DoT, DoH, DoQ, and DNSSEC.',
    'Analyze HTTP/1.1 vs HTTP/2 semantics, status codes, headers, and HTTPS encapsulation over TLS 1.3.',
  ],
  slides: [
    {
      id: 's07-1',
      title: 'Ports, Sockets & 5-Tuple Demultiplexing',
      summary: 'IP addresses deliver packets to a host, while 16-bit port numbers and sockets deliver them to the right process.',
      points: [
        'IANA port ranges (RFC 6335): System/well-known ports span 0–1023, user/registered ports span 1024–49151, and dynamic/ephemeral ports span 49152–65535 (Linux defaults to 32768–60999).',
        'Socket endpoint: A socket pairs an IP address and a transport port (for example 203.0.113.10:443) and serves as the OS file descriptor applications read and write.',
        '5-tuple identity: The kernel routes each incoming packet to a unique socket using protocol, source IP, source port, destination IP, and destination port.',
        'Common service ports: SSH 22/TCP, DNS 53/UDP+TCP, DHCP 67/68/UDP, HTTP 80/TCP, HTTPS 443/TCP+UDP, DoT 853/TCP, DoQ 853/UDP, and NTP 123/UDP.',
        'Listening vs connected sockets: One server socket listening on *:443 can concurrently serve thousands of clients because each client introduces a distinct remote IP:port pair.',
      ],
      code: {
        label: 'Inspecting active sockets and listeners with ss',
        language: 'bash',
        snippet: 'ss -tulnp | head -n 6',
        output: `Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
udp   UNCONN 0      0      127.0.0.53:53       0.0.0.0:*         users:(("systemd-resolve",pid=412))
tcp   LISTEN 0      511    0.0.0.0:443         0.0.0.0:*         users:(("nginx",pid=1104))
tcp   ESTAB  0      0      10.0.2.15:52418     198.51.100.12:443 users:(("curl",pid=2871))`,
      },
      callout: {
        tone: 'tip',
        title: 'Ephemeral Port Exhaustion',
        text: 'High-churn proxies talking to a single upstream IP:port can run out of client ephemeral ports because closed TCP connections linger in TIME_WAIT (~60s on Linux). HTTP keep-alive connection pooling or extra local source IPs solve the bottleneck.',
      },
    },
    {
      id: 's07-2',
      title: 'DHCP DORA & Lease Lifecycle',
      summary: 'DHCP dynamically assigns IPv4 addresses, masks, gateways, DNS servers, and lease timers via a four-step exchange.',
      points: [
        'DORA sequence (RFC 2131): Clients Discover (broadcast), receive an Offer, send a Request (broadcast so unselected servers withdraw), and receive an Ack containing final lease parameters.',
        'UDP ports 67 and 68: Clients transmit from UDP 68 to server port UDP 67 using 0.0.0.0 as source and 255.255.255.255 as destination when unconfigured.',
        'Lease timers T1 and T2: Clients attempt unicast renewal with the issuing server at T1 (50% of lease) and broadcast rebinding to any server at T2 (87.5% of lease).',
        'Relay agents across VLANs: Routers running DHCP relay (IP helper) intercept local broadcasts, add giaddr plus optional Option 82 switch-port info, and unicast to a central DHCP server.',
        'Failure fallback: If no DHCP server responds on IPv4, hosts commonly self-assign an unroutable link-local APIPA address from 169.254.0.0/16.',
      ],
      code: {
        label: 'Condensed DHCP DORA packet capture',
        language: 'text',
        snippet: 'tcpdump -ni eth0 port 67 or port 68',
        output: `12:01:02.104 IP 0.0.0.0.68 > 255.255.255.255.67: BOOTP/DHCP, Request (Discover), xid 0x4b12, Client-Ethernet-Address 52:54:00:aa:11:22
12:01:02.109 IP 10.10.0.1.67 > 10.10.0.42.68:     BOOTP/DHCP, Reply (Offer),    xid 0x4b12, Your-IP 10.10.0.42, Lease 86400s
12:01:02.111 IP 0.0.0.0.68 > 255.255.255.255.67: BOOTP/DHCP, Request (Request),  xid 0x4b12, Requested-IP 10.10.0.42
12:01:02.115 IP 10.10.0.1.67 > 10.10.0.42.68:     BOOTP/DHCP, Reply (Ack),      xid 0x4b12, GW 10.10.0.1, DNS 10.10.0.2`,
      },
      callout: {
        tone: 'warning',
        title: 'Rogue DHCP Defense',
        text: 'Enable DHCP Snooping on access switches so only trusted uplink ports may forward DHCP Offer and Ack packets, stopping rogue devices from handing out malicious default gateways or DNS servers.',
      },
    },
    {
      id: 's07-3',
      title: 'Recursive DNS Hierarchy & Record Types',
      summary: 'DNS translates human-readable domain names into IP addresses and service metadata through a cached global tree.',
      preset: 'dns-lookup',
      points: [
        'Resolution path: OS stub resolver queries a recursive resolver (RD=1), which walks Root (13 anycast identities, a–m.root-servers.net), TLD (.org, .com), and Authoritative nameservers until answered.',
        'Core record types: A (IPv4), AAAA (IPv6), CNAME (alias), MX (mail exchanger), TXT (SPF/DKIM/verification), NS (delegation), PTR (reverse lookup), SRV (service host:port), and HTTPS/SVCB (ALPN and ECH hints).',
        'Positive and negative caching: Resolvers cache answers for the record TTL, and cache NXDOMAIN responses using the zone SOA minimum TTL to protect authoritative servers.',
        'UDP vs TCP on port 53: Standard queries use UDP for low latency; responses truncated with the TC=1 flag, DNSSEC-bloated answers, or AXFR zone transfers retry over TCP/53.',
        'Response codes: NOERROR indicates success (including empty NODATA), NXDOMAIN means the name does not exist, and SERVFAIL signals upstream failure or failed DNSSEC validation.',
      ],
      code: {
        label: 'Tracing delegation from root to authoritative answer',
        language: 'bash',
        snippet: 'dig +short +norecurse AAAA opennet.example @198.51.100.53 && dig +trace opennet.example',
        output: `opennet.example.  300  IN  A      198.51.100.12
opennet.example.  300  IN  AAAA   2001:db8:10::12
;; Query time: 18 msec  |  flags: qr rd ra ad  |  RCODE: NOERROR`,
      },
    },
    {
      id: 's07-4',
      title: 'Encrypted DNS (DoT, DoH, DoQ) & DNSSEC',
      summary: 'DoT, DoH, and DoQ protect DNS confidentiality in transit, while DNSSEC cryptographically authenticates record integrity.',
      points: [
        'DoT (DNS over TLS, RFC 7858): Wraps classic DNS wire messages inside TLS on dedicated TCP port 853, making traffic easy for enterprise firewalls to identify and enforce.',
        'DoH (DNS over HTTPS, RFC 8484): Sends DNS messages as HTTP requests over HTTPS port 443, blending with web traffic and supporting HTTP/2 or HTTP/3 multiplexing.',
        'DoQ (DNS over QUIC, RFC 9250): Runs DNS directly over QUIC on UDP port 853, eliminating TCP head-of-line blocking and supporting 0-RTT/1-RTT encrypted handshakes.',
        'DNSSEC authenticity: Authoritative zones sign RRsets with RRSIG using DNSKEY keys anchored upward by parent DS records, allowing resolvers to set the AD (Authenticated Data) flag.',
        'Complementary guarantees: DNSSEC does NOT encrypt queries (it prevents spoofing and cache poisoning), while DoH/DoT/DoQ do NOT prove an authoritative zone was untampered.',
      ],
      callout: {
        tone: 'info',
        title: 'DoT vs DoH Operational Trade-Off',
        text: 'Enterprise SOC teams often prefer DoT (port 853) on internal networks so DNS policy enforcement stays auditable, while browsers favor DoH (port 443) to bypass restrictive middleboxes that block port 853.',
      },
    },
    {
      id: 's07-5',
      title: 'HTTP/1.1 → HTTP/2 Semantics & HTTPS',
      summary: 'HTTP defines stateless request-response semantics; HTTP/2 replaces text streams with binary multiplexed frames over TLS.',
      points: [
        'Methods and safety: GET and HEAD are safe and idempotent; PUT and DELETE are idempotent; POST is neither; PATCH applies partial updates and is not guaranteed idempotent.',
        'Status code classes: 1xx informational (101 Switching Protocols), 2xx success (200, 201, 204), 3xx redirect (301, 304 Not Modified), 4xx client error (401, 403, 404, 429), 5xx server error (502, 503, 504).',
        'Essential headers: Host selects the virtual server, Authorization carries credentials, Cache-Control and ETag drive caching, Content-Type declares MIME encoding, and Strict-Transport-Security enforces HTTPS.',
        'HTTP/1.1 vs HTTP/2 (RFC 9113): HTTP/1.1 persistent connections still suffer application-level head-of-line blocking; HTTP/2 adds binary framing, HPACK header compression, and concurrent streams over one TCP connection.',
        'HTTPS encapsulation: HTTPS wraps HTTP inside TLS 1.3 (port 443), negotiating the application protocol via the ALPN extension (h2 vs http/1.1) before the first HTTP request is sent.',
      ],
      code: {
        label: 'Observing ALPN negotiation and response headers',
        language: 'bash',
        snippet: 'curl -sSI --http2 https://api.opennet.example/v1/status',
        output: `HTTP/2 200
content-type: application/json
cache-control: max-age=60, s-maxage=300
etag: "a1c9f0"
strict-transport-security: max-age=31536000; includeSubDomains`,
      },
    },
  ],
  quiz: [
    {
      id: 'q07-1',
      question: 'According to RFC 6335, which port range is designated by IANA for dynamic (ephemeral) client ports?',
      options: ['0–1023', '1024–49151', '49152–65535', '32768–49151'],
      correctIndex: 2,
      explanation: 'IANA defines 0–1023 as system (well-known), 1024–49151 as user (registered), and 49152–65535 as dynamic/private/ephemeral ports (though Linux kernels commonly default to 32768–60999).',
    },
    {
      id: 'q07-2',
      question: 'At what percentages of a DHCP lease duration do the T1 (unicast renew) and T2 (broadcast rebind) timers fire by default?',
      options: ['50% and 87.5%', '25% and 75%', '60% and 90%', '75% and 95%'],
      correctIndex: 0,
      explanation: 'Under RFC 2131, T1 fires at 50% of the lease time to renew via unicast with the original DHCP server, and T2 fires at 87.5% to broadcast a rebind request to any available server.',
    },
    {
      id: 'q07-3',
      question: 'A stub resolver receives a DNS response with the flags "qr rd ra" and TC=1 over UDP port 53. What should it do next?',
      options: [
        'Treat the domain as nonexistent (NXDOMAIN)',
        'Discard the answer and switch to DHCP option 6',
        'Retry the DNS query using ICMP Echo Request',
        'Retry the query over TCP port 53 to fetch the full response',
      ],
      correctIndex: 3,
      explanation: 'TC=1 means the UDP DNS reply was truncated because it exceeded the allowed payload size; the client should immediately re-query the resolver over TCP port 53.',
    },
    {
      id: 'q07-4',
      question: 'Which statement accurately contrasts DNS over HTTPS (DoH) with DNSSEC?',
      options: [
        'DoH signs resource records with RRSIG; DNSSEC encrypts queries over UDP 853',
        'DoH encrypts transport between stub and resolver over TCP/UDP 443; DNSSEC cryptographically verifies record authenticity and integrity',
        'DoH replaces authoritative nameservers; DNSSEC prevents DDoS amplification attacks',
        'Enabling DNSSEC automatically encrypts DNS payloads without needing DoT or DoH',
      ],
      correctIndex: 1,
      explanation: 'DoH (RFC 8484) protects query confidentiality and integrity in transit over HTTPS port 443, whereas DNSSEC signs zone records (RRSIG/DNSKEY/DS) without encrypting DNS traffic.',
    },
    {
      id: 'q07-5',
      question: 'Which transport protocol and port combination is standardized for DNS over QUIC (DoQ, RFC 9250)?',
      options: ['TCP port 443', 'TCP port 853', 'UDP port 853', 'UDP port 5353'],
      correctIndex: 2,
      explanation: 'RFC 9250 standardizes DoQ on UDP port 853, whereas DoT uses TCP port 853 and DoH uses HTTPS port 443. UDP 5353 is mDNS.',
    },
    {
      id: 'q07-6',
      question: 'Why does HTTP/2 still suffer from transport-level head-of-line blocking under packet loss?',
      options: [
        'HTTP/2 sends plain ASCII headers without framing',
        'HTTP/2 opens a separate TCP connection per image asset',
        'HPACK disables TLS 1.3 ALPN negotiation',
        'All multiplexed HTTP/2 streams share a single ordered TCP byte stream',
      ],
      correctIndex: 3,
      explanation: 'Although HTTP/2 eliminates HTTP/1.1 application head-of-line blocking via multiplexed binary streams, a single lost TCP packet stalls delivery of all streams at the OS TCP buffer until retransmitted.',
    },
  ],
  challenge: {
    id: 'ch07',
    title: 'Client Onboarding Trace Forensics',
    scenario: 'A workstation boots on VLAN 20, requests a lease, resolves an API over encrypted DNS, and fetches a cached JSON status endpoint. Extract the exact operational details from the trace below.',
    artifactLabel: 'Combined DHCP + DNS + HTTP Diagnostic Log',
    artifact: `[DHCP] 10:14:01.022 0.0.0.0:68 -> 255.255.255.255:67 DISCOVER xid=0x91e4
[DHCP] 10:14:01.028 10.20.0.1:67 -> 10.20.0.55:68 OFFER lease=7200s
[DHCP] 10:14:01.030 0.0.0.0:68 -> 255.255.255.255:67 REQUEST ip=10.20.0.55
[DHCP] 10:14:01.034 10.20.0.1:67 -> 10.20.0.55:68 ACK gw=10.20.0.1 dns=10.20.0.2
[DNS]  10:14:01.110 stub -> 10.20.0.2:853 (TLS/TCP) Q: AAAA api.internal.test
[DNS]  10:14:01.124 flags: qr rd ra ad | RCODE: NOERROR | TTL: 180
[HTTP] 10:14:01.160 GET /v1/health | ALPN: h2 | TLSv1.3
[HTTP] 10:14:01.178 304 Not Modified | ETag: "v92" | Cache-Control: max-age=60`,
    hint: 'Check T1 = 50% of the DHCP lease in seconds, the encrypted DNS protocol using TLS over TCP/853, the DNS flag proving DNSSEC validation, and the HTTP status semantics.',
    fields: [
      { id: 'f1', label: 'DHCP T1 renewal time (in seconds)', placeholder: 'e.g. 3600', regex: '^3600s?$' },
      { id: 'f2', label: 'Encrypted DNS protocol used (acronym)', placeholder: 'e.g. DoH or DoT or DoQ', match: ['dot', 'dns over tls'] },
      { id: 'f3', label: 'DNS response flag confirming DNSSEC validation', placeholder: 'e.g. ra', match: ['ad', 'ad=1'] },
      { id: 'f4', label: 'HTTP protocol negotiated by ALPN h2', placeholder: 'e.g. HTTP/1.1', match: ['http/2', 'http2', 'h2'] },
    ],
  },
};
