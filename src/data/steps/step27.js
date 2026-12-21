export default {
  number: 27,
  slug: 'step27',
  title: 'Trust & Plumbing: DNSSEC, NTP/PTP, 802.1X & mTLS',
  preset: 'tls-mlkem',
  hasSubnetCalc: false,
  objectives: [
    'Trace DNSSEC RRSIG, DNSKEY, and DS chain-of-trust validation and diagnose SERVFAIL on broken signatures.',
    'Compare NTPv4 stratum hierarchy (plus NTS) against hardware-timestamped IEEE 1588 PTP sub-microsecond sync.',
    'Secure physical/radio access with 802.1X/RADIUS 1812 and automate zero-trust mTLS via SPIFFE/SPIRE short-lived SVIDs.',
  ],
  slides: [
    {
      id: 's27-1',
      title: 'DNSSEC: RRSIG, DNSKEY & DS Chain of Trust',
      summary: 'DNSSEC cryptographically signs DNS records to stop spoofing and cache poisoning — returning SERVFAIL whenever signatures break — while leaving privacy to DoT or DoH.',
      points: [
        'Authenticity, not encryption: DNSSEC prevents forged DNS replies (such as Kaminsky cache poisoning) using public-key signatures; pair it with DoT (:853) or DoH (:443) to encrypt queries in transit.',
        'Key records in the chain: RRSIG holds the signature over an RRset; DNSKEY publishes zone public keys (ZSK signs everyday records, KSK signs the DNSKEY set); DS (Delegation Signer) in the parent zone stores a hash of the child KSK.',
        'Root-down validation: Validating resolvers pin the Root (.) trust anchor, follow DS → DNSKEY → RRSIG down each delegation, and use NSEC/NSEC3 to prove a record legitimately does not exist.',
        'Strict failure semantics: Expired signatures, bad clock skew, or mismatched DS/DNSKEY hashes force validating resolvers to return SERVFAIL (setting the AD flag only when every link validates cleanly).',
      ],
      preset: 'dns-lookup',
      code: {
        label: 'Verifying DNSSEC AD flag vs SERVFAIL on a broken DS link',
        language: 'bash',
        snippet: `dig +dnssec opennet.org A
dig broken-ds.example A`,
        output: `;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 48210
;; flags: qr rd ra ad; QUERY: 1, ANSWER: 2
198.51.100.12
RRSIG A 13 2 300 20270115000000 20261215000000 41209 opennet.org. ...

;; ->>HEADER<<- opcode: QUERY, status: SERVFAIL, id: 48211
;; EDE: 6 (Bogus) (no valid DS -> DNSKEY match for broken-ds.example)`,
      },
      callout: {
        tone: 'warning',
        title: 'Classic Outage: KSK Rollover Without Updating DS',
        text: 'Rotating a zone’s Key Signing Key (DNSKEY) before publishing the new DS digest at the parent registrar instantly turns your domain into SERVFAIL across validating resolvers worldwide until the hash matches.',
      },
    },
    {
      id: 's27-2',
      title: 'Time Sync: NTPv4 Stratum vs IEEE 1588 PTP',
      summary: 'Accurate clocks underpin TLS validity checks, DNSSEC RRSIG lifetimes, and incident logs — NTPv4 serves milliseconds over WAN while PTP hits nanoseconds with hardware.',
      points: [
        'Stratum hierarchy (NTPv4, UDP/123): Stratum 0 is an atomic or GPS receiver; Stratum 1 attaches directly to Stratum 0; Stratum 2 syncs to Stratum 1 (up to Stratum 15; Stratum 16 means unsynchronized).',
        'Securing NTP with NTS (RFC 8915): Traditional NTP packets are unauthenticated; Network Time Security bootstraps keys over TLS 1.3 (TCP/4460) and authenticates every UDP/123 reply with AEAD tags to stop time-shifting attacks.',
        'IEEE 1588 PTP precision: Financial exchanges, 5G radios, and distributed databases run PTP (UDP/319 event, UDP/320 general) with NIC and switch hardware timestamping (Boundary/Transparent Clocks) to remove OS and queuing jitter.',
        'Operational failure modes: Severe clock skew breaks mTLS cert windows, Kerberos tickets, and DNSSEC validation simultaneously — always deploy at least 4 independent sources so chrony rejects falsetickers.',
      ],
      code: {
        label: 'Comparing NTPv4 chrony status with hardware-timestamped PTP',
        language: 'bash',
        snippet: `chronyc tracking
ptp4l -i eth0 -m -s`,
        output: `Reference ID    : C6336405 (ntp1.opennet.local)
Stratum         : 2
System time     : 0.000142819 seconds fast of NTP time
Root delay      : 0.001820411 seconds

ptp4l[812.40]: master offset        -18 s2 freq  -14210 path delay       412`,
      },
    },
    {
      id: 's27-3',
      title: '802.1X NAC: Supplicant, Authenticator & RADIUS',
      summary: 'IEEE 802.1X blocks untrusted hosts at Layer 2 by holding switch ports and Wi-Fi SSIDs locked until RADIUS verifies identity credentials or client certificates.',
      points: [
        'Three-party architecture: The Supplicant (endpoint OS/agent) requests entry; the Authenticator (switch or Wi-Fi AP) holds the port closed; the Authentication Server (RADIUS, e.g., FreeRADIUS or ISE) validates credentials.',
        'Wire protocols: Supplicant ↔ Authenticator exchange EAPoL (EAP over LAN, EtherType 0x888E, pure L2). The Authenticator wraps EAP inside RADIUS (UDP/1812 authentication, UDP/1813 accounting; or RadSec TCP/2083 TLS).',
        'Dynamic segmentation: Upon Access-Accept, RADIUS can assign VLAN IDs or downloadable ACLs dynamically — steering staff laptops, IP phones, and contractors onto separate subnets from the same physical switch port.',
        'Headless fallback (MAB): Devices lacking a supplicant (printers, badges) can fall back to MAC Authentication Bypass, which must place them inside strictly firewalled VLANs because MAC addresses are trivially spoofed.',
      ],
      callout: {
        tone: 'info',
        title: 'Choose EAP-TLS Over Password Auth',
        text: 'Certificate-based EAP-TLS delivers strong mutual cryptographic proof between endpoint and RADIUS with zero password-reuse or credential-relay exposure.',
      },
    },
    {
      id: 's27-4',
      title: 'Mutual TLS (mTLS) & Zero-Trust Service Auth',
      summary: 'mTLS upgrades standard HTTPS so both client and server prove cryptographic identity during the handshake, stopping lateral movement inside flat internal networks.',
      points: [
        'Two-way handshake proof: Unlike browser TLS (server cert only), mTLS requires the client to send Certificate and CertificateVerify signed by its private key before the server processes any request.',
        'Identity over IP addresses: Inside Kubernetes or cloud VPCs, source IPs churn rapidly and can be spoofed across misconfigured NATs; mTLS authorizes callers by verified X.509 SAN URI/DNS fields instead.',
        'Common mTLS outage traps: Missing intermediate CA bundles, expired leaf certs, clock skew across nodes, or stale SAN allowlists account for the vast majority of sudden service-to-service 403/handshake drops.',
        'The secret-sprawl problem: Manually rotating static .pem files across hundreds of microservices leads to leaks and 3 a.m. expiration outages — motivating automated workload identity planes.',
      ],
      preset: 'tls-mlkem',
      code: {
        label: 'Testing a mutual TLS endpoint and checking verification status',
        language: 'bash',
        snippet: 'openssl s_client -connect payments.internal:8443 -cert svc.crt -key svc.key -CAfile bundle.pem',
        output: `depth=1 CN = OpenNet Workload Intermediate CA
verify return:1
depth=0 CN = payments.internal
verify return:1
    Peer signing digest: SHA256
    Verify return code: 0 (ok)`,
      },
    },
    {
      id: 's27-5',
      title: 'SPIFFE/SPIRE Short-Lived Workload Identity',
      summary: 'SPIFFE standardizes portable workload URIs and short-lived X.509/JWT SVIDs, while SPIRE attests hosts and processes automatically to eliminate static secrets.',
      points: [
        'SPIFFE ID format: Every workload gets a platform-agnostic URI — spiffe://<trust-domain>/<workload-path>, such as spiffe://prod.opennet.org/ns/billing/sa/ledger.',
        'SVID credentials: Workloads receive short-lived SPIFFE Verifiable Identity Documents — X.509-SVIDs (for mTLS sockets) or JWT-SVIDs (for L7 HTTP proxies) — typically valid for just 1 hour and rotated around the halfway mark.',
        'SPIRE attestation flow: SPIRE Server acts as the issuing CA; the per-node SPIRE Agent executes node attestation (cloud metadata, TPM, k8s token) and workload attestation (kernel UID, cgroup, pod label) before issuing keys over a local Unix socket.',
        'Revocation without CRL stalls: Because SVIDs expire automatically within minutes to hours and never touch disk as long-lived secrets, a compromised credential loses utility rapidly without brittle OCSP/CRL checks blocking traffic.',
      ],
      code: {
        label: 'Fetching an auto-rotated X.509-SVID from the local SPIRE Workload API',
        language: 'bash',
        snippet: 'spire-agent api fetch x509 -socketPath /run/spire/sockets/agent.sock',
        output: `Received 1 svid after 4.182ms

SPIFFE ID:      spiffe://prod.opennet.org/ns/billing/sa/ledger
SVID Valid After: 2026-12-21 04:00:00 +0000 UTC
SVID Valid Until: 2026-12-21 05:00:00 +0000 UTC
Trust Bundle:   spiffe://prod.opennet.org (1 root CA)`,
      },
      callout: {
        tone: 'tip',
        title: 'One Connected Trust Foundation',
        text: 'Accurate NTP/PTP clocks protect DNSSEC RRSIG and 1-hour SVID expiry checks, 802.1X locks down physical ports before IP traffic flows, and SPIFFE-backed mTLS verifies every east-west microservice call.',
      },
    },
  ],
  quiz: [
    {
      id: 'q27-1',
      question: 'A zone administrator rotates their DNSKEY KSK but forgets to update the DS record in the parent .org zone. What do validating DNSSEC resolvers return to clients?',
      options: [
        'NXDOMAIN indicating the domain was deleted',
        'NOERROR with the unsigned A record stripped of its RRSIG',
        'REFUSED on TCP/443 only',
        'SERVFAIL because the DS-to-DNSKEY chain of trust fails validation',
      ],
      correctIndex: 3,
      explanation: 'A validating resolver must treat a broken DS-to-DNSKEY match as bogus and return SERVFAIL rather than passing potentially spoofed records.',
    },
    {
      id: 'q27-2',
      question: 'Why do security teams deploy DoT or DoH alongside DNSSEC instead of relying on DNSSEC alone?',
      options: [
        'DNSSEC verifies authenticity and integrity via signatures, not confidentiality — queries stay plaintext without DoT/DoH',
        'DNSSEC only protects IPv6 AAAA records and skips IPv4 A records',
        'DoH replaces the Root (.) trust anchor with BGP RPKI',
        'DNSSEC disables TTL caching on recursive resolvers',
      ],
      correctIndex: 0,
      explanation: 'DNSSEC cryptographically signs answers against tampering and poisoning, while DoT (:853) and DoH (:443) encrypt the DNS transport channel to stop eavesdropping.',
    },
    {
      id: 'q27-3',
      question: 'What enables IEEE 1588 PTP to reach sub-microsecond accuracy compared with standard software-timestamped NTPv4?',
      options: [
        'PTP uses larger RSA-4096 keys on every time packet',
        'PTP connects every host directly to a Stratum 16 server',
        'PTP performs NIC and switch hardware timestamping (Boundary/Transparent Clocks) to remove OS and queuing jitter',
        'PTP disables UDP entirely and runs over Ethernet broadcasts only',
      ],
      correctIndex: 2,
      explanation: 'Hardware timestamping at the NIC MAC/PHY and PTP-aware switches eliminates variable OS scheduling and packet-queuing delays, achieving nanosecond-to-sub-microsecond sync.',
    },
    {
      id: 'q27-4',
      question: 'In an 802.1X wired enterprise deployment, which protocol runs between the Authenticator switch and the Authentication Server, and on which default UDP port?',
      options: [
        'EAPoL over UDP/53',
        'RADIUS over UDP/1812',
        'DHCP over UDP/67',
        'NTS over TCP/4460',
      ],
      correctIndex: 1,
      explanation: 'Supplicant and Authenticator speak L2 EAPoL (EtherType 0x888E); the Authenticator encapsulates EAP inside RADIUS authentication requests sent to UDP/1812 (accounting on UDP/1813).',
    },
    {
      id: 'q27-5',
      question: 'How does mutual TLS (mTLS) improve east-west authorization inside a microservices cluster over one-way TLS?',
      options: [
        'It eliminates the need for X.509 certificates or CAs',
        'It bypasses encryption on internal private RFC 1918 subnets',
        'It requires the client to prove identity via Certificate and CertificateVerify, authorizing callers by SAN URI rather than IP',
        'It forces all backend services to share one static password file',
      ],
      correctIndex: 2,
      explanation: 'mTLS authenticates both endpoints cryptographically, enabling zero-trust policies bound to verified SAN identities rather than ephemeral or spoofable source IPs.',
    },
    {
      id: 'q27-6',
      question: 'Which core advantage do SPIRE-issued 1-hour X.509-SVIDs deliver compared with manually deployed 1-year static TLS certificates?',
      options: [
        'Automatic node/workload attestation and rapid key rotation shrink blast radius without brittle CRL/OCSP checks',
        'SVIDs never expire and can be checked directly into Git repositories',
        'SPIRE removes the need for accurate system clocks on worker nodes',
        'SVIDs replace L2 switch MAC tables during 802.1X port admission',
      ],
      correctIndex: 0,
      explanation: 'SPIRE attests the host and running process before delivering short-lived SVIDs over a Unix socket and rotating them automatically, eliminating static secrets and reducing revocation exposure.',
    },
  ],
  challenge: {
    id: 'ch27',
    title: 'Zero-Trust Plumbing & Identity Audit',
    scenario: 'Review the five infrastructure audit findings below covering DNSSEC, NTPv4, PTP, 802.1X, and SPIFFE workload identity, and submit each verified answer.',
    artifactLabel: 'trust-plumbing-audit.log',
    artifact: `[1] DNSSEC Parent/Child Check
    .org DS digest  = 8F2A...11C0
    opennet.org KSK = 4C91...9E04  (MISMATCH after uncoordinated KSK rollover)
    -> What RCODE must a validating resolver return?

[2] Corporate NTPv4 Topology
    gps-ref0 (GPS antenna)        = Stratum 0
    ntp-core1 (wired to gps-ref0) = Stratum 1
    ntp-app1  (syncs to ntp-core1)= Stratum <N>

[3] High-Frequency Trading DC Clock Sync
    UDP/319 event + UDP/320 general with NIC/switch hardware timestamping
    -> Three-letter protocol acronym (IEEE 1588)

[4] Wired Campus 802.1X Switch Config
    Supplicant <-> Switch: EAPoL (0x888E)
    Switch <-> FreeRADIUS Authentication Server: UDP/<PORT>

[5] SPIFFE Workload Identity
    X.509-SVID SAN URI: spiffe://prod.opennet.org/ns/billing/sa/ledger
    -> Extract the exact SPIFFE trust domain`,
    hint: 'Broken DNSSEC returns SERVFAIL; syncing to Stratum 1 gives Stratum 2; IEEE 1588 is PTP; RADIUS auth uses UDP/1812; trust domain sits immediately after spiffe:// before the next slash.',
    fields: [
      {
        id: 'f1',
        label: '[DNSSEC] Resolver RCODE on DS/DNSKEY mismatch',
        placeholder: 'e.g. NXDOMAIN',
        match: ['servfail'],
      },
      {
        id: 'f2',
        label: '[NTP] Stratum level of ntp-app1 syncing to Stratum 1',
        placeholder: 'e.g. 1',
        match: ['2', 'stratum 2', 'stratum2'],
      },
      {
        id: 'f3',
        label: '[IEEE 1588] Sub-microsecond hardware-timestamped time protocol',
        placeholder: 'e.g. NTP',
        match: ['ptp', 'ieee 1588', '1588', 'ieee 1588 ptp'],
      },
      {
        id: 'f4',
        label: '[802.1X] Default RADIUS authentication UDP port',
        placeholder: 'e.g. 1813',
        match: ['1812', 'udp 1812', 'udp/1812'],
      },
      {
        id: 'f5',
        label: '[SPIFFE] Trust domain in spiffe://prod.opennet.org/ns/billing/sa/ledger',
        placeholder: 'e.g. dev.example.org',
        match: ['prod.opennet.org'],
      },
    ],
  },
};
