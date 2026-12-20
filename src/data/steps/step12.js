export default {
  number: 12,
  slug: 'step12',
  title: 'Load Balancing, Reverse Proxies, CDN & Anycast',
  preset: 'dns-lookup',
  hasSubnetCalc: false,
  objectives: [
    'Select load-balancing algorithms and contrast Layer 4 Direct Server Return (DSR) against Layer 7 TLS termination.',
    'Explain nginx/Envoy reverse-proxy routing, SNI, forwarded headers, and dynamic xDS configuration.',
    'Design global edge delivery using CDN cache keys, invalidation patterns, and BGP Anycast routing.',
  ],
  slides: [
    {
      id: 's12-1',
      title: 'Load Balancing Algorithms & Health Checks',
      summary: 'Load balancers spread requests across healthy backends while preserving locality and shedding failing nodes fast.',
      points: [
        'Stateless & dynamic algorithms: Round-robin cycles evenly; weighted RR honors instance size; least-connections and least-response-time protect slow or bursty workers.',
        'Consistent hashing & Maglev: Maps session or cache keys onto a ring/lookup table so adding or losing one backend only remaps ~1/N keys instead of flushing every cache.',
        'Active health probes: Periodic TCP connects or HTTP GET /healthz checks verify liveness; consecutive failures eject an unhealthy backend from rotation.',
        'Passive outlier detection: Tracks live error ratios (5xx spikes, timeouts) inside normal user traffic and temporarily trips a circuit breaker before active probes notice.',
        'Graceful draining: On deployment, load balancers stop sending new connections to a retiring pod while allowing in-flight requests to finish cleanly.',
      ],
      callout: {
        tone: 'tip',
        title: 'Shallow vs Deep Health Checks',
        text: 'Avoid wiring /healthz directly to every downstream database call: a brief DB hiccup will make every web pod fail health checks at once and trigger a cascading outage. Keep liveness shallow and readiness scoped.',
      },
    },
    {
      id: 's12-2',
      title: 'Layer 4 Load Balancing & Direct Server Return (DSR)',
      summary: 'L4 balancers forward flows at line rate without terminating TLS; DSR lets massive response payloads bypass the balancer entirely.',
      points: [
        'L4 packet forwarding: Operates on IP/port 5-tuples (TCP/UDP) with ECMP or Maglev hashing — very low CPU overhead and zero visibility into HTTP headers or paths.',
        'Full NAT vs DSR: In NAT mode, both request and response traverse the load balancer (creating egress bandwidth bottlenecks); in DSR, only small inbound requests hit the LB.',
        'How DSR works: The LB rewrites the destination MAC (L2 same-subnet) or wraps the packet in IPIP/GRE/GUE (L3 cross-subnet) while leaving the Virtual IP (VIP) intact as destination IP.',
        'Backend loopback VIP: Every backend configures the VIP on its loopback interface (lo) with ARP suppression (arp_ignore/arp_announce) so replies leave straight to the client wearing the VIP source IP.',
        'Ideal workloads: Video streaming, file downloads, and DNS clusters where outbound bytes dwarf inbound requests by 10× to 100×.',
      ],
      code: {
        label: 'Inbound vs outbound flow in L4 DSR mode',
        language: 'text',
        snippet: 'Asymmetric packet path (VIP 203.0.113.10)',
        output: `Request:  Client -> L4 LB (rewrite DstMAC to Backend 2) -> Backend 2 (VIP on lo, ARP suppressed)
Response: Backend 2 (Src=VIP 203.0.113.10) -------------> Client (bypasses L4 LB completely!)`,
      },
    },
    {
      id: 's12-3',
      title: 'L7 Reverse Proxies: TLS Termination, SNI & Envoy/nginx',
      summary: 'L7 reverse proxies terminate TLS, parse HTTP semantics, and apply fine-grained routing, retries, and observability.',
      points: [
        'TLS termination & SNI: Clients send the target hostname unencrypted in the TLS ClientHello SNI extension (unless ECH is active), letting one proxy IP serve thousands of domain certificates.',
        'Smart HTTP routing: Matches URL paths (/api/v2), Host headers, cookies, or gRPC methods to perform canary splits, rate limiting, header injection, and automatic retries.',
        'Client IP preservation: Because the proxy creates a new TCP connection to origin, it appends the original client address in X-Forwarded-For or standardized RFC 7239 Forwarded headers.',
        'nginx vs Envoy: nginx excels as a lightweight event-driven edge proxy and static server with declarative reload configs; Envoy adds native gRPC/HTTP3, deep L7 metrics, and dynamic xDS control-plane APIs.',
        'Zero-trust re-encryption: Security-critical deployments terminate user TLS at the L7 edge and immediately open an internal mTLS session to backend services.',
      ],
      code: {
        label: 'Envoy-style L7 path routing & forwarded header example',
        language: 'yaml',
        snippet: 'virtual_hosts routing snippet',
        output: `routes:
  - match: { prefix: "/api/v2/" }
    route: { cluster: api_v2_canary, timeout: 5s, retry_policy: { retry_on: "5xx", num_retries: 2 } }
  - match: { prefix: "/" }
    route: { cluster: web_frontend }`,
      },
    },
    {
      id: 's12-4',
      title: 'CDN Edge Caching, Cache Keys & Invalidation',
      summary: 'CDNs shrink latency and offload origins by storing cacheable HTTP responses across globally distributed Points of Presence.',
      preset: 'dns-lookup',
      points: [
        'Cache key composition: Default key combines scheme, host, path, and query string — stripping tracking parameters (utm_*) or pinning Vary carefully prevents cache fragmentation.',
        'Cache-Control directives: s-maxage overrides max-age exclusively for shared CDN caches; stale-while-revalidate serves slightly expired bytes instantly while refreshing in the background.',
        'Origin Shield & collapsed forwarding: Coalesces simultaneous cache misses from dozens of edge PoPs into a single request to the origin server, preventing thundering-herd collapses.',
        'Conditional validation: Using ETag / If-None-Match allows edges to revalidate cheaply with a 304 Not Modified body-less response.',
        'Targeted invalidation: Surrogate-Key / cache-tag headers let teams purge millions of related product pages in seconds via API instead of waiting on TTL expiry.',
      ],
      code: {
        label: 'CDN edge cache hit/miss response headers',
        language: 'text',
        snippet: 'curl -sSI https://cdn.opennet.example/app.js',
        output: `HTTP/3 200
cache-control: public, max-age=300, s-maxage=86400, stale-while-revalidate=60
vary: Accept-Encoding
surrogate-key: release-v42 static-assets
cf-cache-status: HIT   (age: 412s, pop: MAA)`,
      },
      callout: {
        tone: 'warning',
        title: 'Never Cache Private Auth Responses',
        text: 'Responses carrying Set-Cookie or user-specific JSON must return Cache-Control: private, no-store so shared CDN edges never accidentally serve one customer data to another.',
      },
    },
    {
      id: 's12-5',
      title: 'BGP Anycast vs GeoDNS Global Traffic Routing',
      summary: 'BGP Anycast advertises one IP prefix from many PoPs worldwide, letting internet routing steer users to the nearest healthy edge.',
      points: [
        'How Anycast works: Dozens or hundreds of edge PoPs originate the exact same prefix (for example 1.1.1.1/32 or 203.0.113.0/24) over BGP; upstream ISPs pick the topologically shortest healthy path.',
        'Instant failover & DDoS absorption: If one PoP loses power or BGP peering, traffic reroutes automatically; volumetric floods scatter across global PoPs instead of saturating one data center.',
        'Anycast vs GeoDNS: GeoDNS returns different IPs per resolver geography (vulnerable to stale DNS TTLs and resolvers located far from users); Anycast steers packets dynamically at L3 with zero DNS TTL lag.',
        'UDP excels; TCP needs care: Stateless UDP protocols like DNS love Anycast; long-lived TCP/QUIC flows require consistent ECMP hashing and route stability so mid-stream BGP shifts do not reset sockets.',
        'Combined real-world pattern: Major CDNs advertise Anycast IPs globally into L4 DSR/eBPF nodes (Maglev), which fan out cleanly to local L7 Envoy/nginx TLS edge proxies backed by tiered caching.',
      ],
      callout: {
        tone: 'info',
        title: 'The Anycast Routing Paradox',
        text: 'BGP chooses fewest AS hops, not always lowest millisecond latency. A regional ISP without local peering might hairpin packets to another continent, so CDNs combine Anycast with peering optimization and BGP communities.',
      },
    },
  ],
  quiz: [
    {
      id: 'q12-1',
      question: 'In a Layer 4 load balancer using Direct Server Return (DSR), how do large HTTP response packets reach the client?',
      options: [
        'Backends send responses straight back to the client wearing the VIP as source IP, bypassing the load balancer',
        'Backends tunnel responses through an L7 Envoy proxy back into the L4 load balancer',
        'Responses are redirected via HTTP 302 to a secondary IP address',
        'Clients must open a second UDP connection to retrieve response payloads',
      ],
      correctIndex: 0,
      explanation: 'DSR forwards inbound requests via MAC rewrite or IPIP/GRE/GUE encapsulation while leaving the VIP intact; backends hold that VIP on loopback (ARP suppressed) and reply directly to the client.',
    },
    {
      id: 'q12-2',
      question: 'Which TLS ClientHello extension allows a single L7 reverse-proxy IP address to present the right X.509 certificate among hundreds of hosted domains?',
      options: ['ALPN', 'SNI', 'OCSP', 'HSTS'],
      correctIndex: 1,
      explanation: 'Server Name Indication (SNI) conveys the requested domain name during the TLS handshake before the server selects and returns its certificate.',
    },
    {
      id: 'q12-3',
      question: 'Which Cache-Control header directive lets a shared CDN cache a response for 24 hours (86400s) while keeping browser caches capped at 5 minutes (300s)?',
      options: [
        'Cache-Control: private, max-age=86400',
        'Cache-Control: max-age=300, no-store',
        'Cache-Control: public, max-age=300, s-maxage=86400',
        'Cache-Control: must-revalidate=86400',
      ],
      correctIndex: 2,
      explanation: 's-maxage applies exclusively to shared caches (CDNs and proxies) and overrides max-age for them, while browsers continue obeying max-age=300.',
    },
    {
      id: 'q12-4',
      question: 'Why do CDN providers enable "collapsed forwarding" (request coalescing) with an Origin Shield when a popular cached asset expires?',
      options: [
        'To encrypt the origin certificate with post-quantum keys',
        'To merge thousands of simultaneous cache misses into a single upstream origin fetch',
        'To disable ETag revalidation headers',
        'To distribute BGP routes between peering IXPs',
      ],
      correctIndex: 1,
      explanation: 'Without request coalescing, a thundering herd of concurrent misses hits the origin simultaneously on TTL expiry; collapsed forwarding lets one request fetch and populate the cache for all waiters.',
    },
    {
      id: 'q12-5',
      question: 'Which primary operational advantage does BGP Anycast offer over GeoDNS for global edge traffic steering?',
      options: [
        'Anycast automatically encrypts HTTP payloads without TLS certificates',
        'Anycast allows every origin server to run on private RFC 1918 addresses',
        'Anycast guarantees zero packet loss across transatlantic fiber cuts',
        'Anycast reroutes around PoP failures at Layer 3 immediately without waiting on DNS TTL expiry',
      ],
      correctIndex: 3,
      explanation: 'GeoDNS answers can stay cached in client resolvers until TTL expires and depend on resolver location; BGP Anycast withdraws or shifts the shared prefix at L3 quickly and absorbs DDoS across many PoPs.',
    },
    {
      id: 'q12-6',
      question: 'Why is consistent hashing (or Maglev) preferred over simple modulo hashing (hash % N) for distributed caching pools?',
      options: [
        'Adding or removing one backend remaps only ~1/N of keys instead of reshuffling nearly the entire cache',
        'Modulo hashing cannot operate over IPv6 addresses',
        'Consistent hashing compresses HTTP response bodies at the edge',
        'Modulo hashing requires L7 TLS termination at every switch',
      ],
      correctIndex: 0,
      explanation: 'With hash % N, changing N changes almost every key bucket assignment, triggering a cache-miss storm. Consistent hashing and Maglev keep remapping minimal when cluster size changes.',
    },
  ],
  challenge: {
    id: 'ch12',
    title: 'Global Edge Delivery & Proxy Architecture Check',
    scenario: 'A high-traffic video platform terminates incoming connections via BGP-advertised PoPs, hands inbound packets to backends bypassing the LB on return, reads the real client IP at the L7 proxy, and serves JS bundles with CDN-specific TTL overrides. Identify all four mechanisms.',
    artifactLabel: 'Edge PoP Architecture & Header Snapshot',
    artifact: `[Global Routing] Identical prefix 203.0.113.0/24 advertised via BGP from 180 PoPs
[L4 Tier]        MAC rewrite to backend VIP on lo (arp_ignore=1); replies go direct to client
[L7 Proxy]       Envoy terminates TLS (SNI: video.opennet.example), sets X-Forwarded-For: 198.51.100.44
[CDN Header]     Cache-Control: public, max-age=120, s-maxage=3600, stale-while-revalidate=30`,
    hint: 'Identify the BGP global routing model, the L4 return-bypass acronym, the TLS extension selecting the domain cert, and the CDN-only Cache-Control TTL in seconds.',
    fields: [
      { id: 'f1', label: 'Global BGP routing technique used across 180 PoPs', placeholder: 'e.g. GeoDNS or Anycast', match: ['anycast', 'bgp anycast'] },
      { id: 'f2', label: 'L4 load-balancing return-bypass mode (acronym)', placeholder: 'e.g. DSR', match: ['dsr', 'direct server return'] },
      { id: 'f3', label: 'TLS extension selecting cert at L7 proxy (acronym)', placeholder: 'e.g. ALPN or SNI', match: ['sni', 'server name indication'] },
      { id: 'f4', label: 'Shared CDN TTL in seconds (s-maxage)', placeholder: 'e.g. 3600', regex: '^3600s?$' },
    ],
  },
};
