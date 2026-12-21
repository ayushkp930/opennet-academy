export default {
  number: 16,
  slug: 'step16',
  title: 'Firewalls, RPKI, Zero Trust & AI-Agent NHI',
  preset: 'ebpf-xdp',
  hasSubnetCalc: false,
  objectives: [
    'Contrast stateful NGFWs with BGP Route Origin Validation (RPKI/ROA/ROV) defending against prefix hijacks.',
    'Replace perimeter VPN trust with Zero Trust Network Access (ZTNA) and SASE architecture.',
    'Secure workloads and autonomous AI agents with Non-Human Identity (NHI), short-lived mTLS, and sender-constrained scoped tokens.',
  ],
  slides: [
    {
      id: 's16-1',
      title: 'Stateful Firewalls, NGFWs & Micro-Segmentation',
      summary: 'Modern network enforcement pairs stateful session tracking with L7 application inspection and east-west micro-segmentation to contain lateral movement.',
      points: [
        'Stateless vs stateful: stateless ACLs evaluate each packet independently; stateful firewalls maintain conntrack tables so return packets pass only for established sessions.',
        'Next-Gen Firewall (NGFW): adds L7 App-ID, IPS exploit signatures, identity-aware rules, and optional TLS inspection (beware cert pinning, HSTS, and privacy compliance).',
        'Default-deny posture: explicitly permit only required flows and log drops rather than relying on fragile deny-lists.',
        'Micro-segmentation: enforces fine-grained east-west policies per workload or namespace so one breached pod cannot scan an entire subnet.',
      ],
      preset: 'ebpf-xdp',
      code: {
        label: 'Minimal Stateful nftables Egress Policy',
        language: 'text',
        snippet: `table inet filter {
  chain output {
    type filter hook output priority 0; policy drop;
    ct state established,related accept
    oif lo accept
    tcp dport 443 ip daddr @approved_apis accept
    log prefix "EGRESS_DROP: " counter drop
  }
}`,
        output: 'Only established replies, loopback, and allowlisted HTTPS endpoints can leave the host.',
      },
    },
    {
      id: 's16-2',
      title: 'BGP Security: RPKI, ROAs & ROV',
      summary: 'RPKI Route Origin Validation cryptographically blocks unauthorized origin ASNs and overly specific prefix hijacks before they poison global routing tables.',
      points: [
        'Why BGP needs RPKI: classic BGP trusts neighbor claims implicitly, exposing traffic to accidental leaks and malicious more-specific (/24 beating /22) prefix hijacks.',
        'Signed ROA objects: Resource Public Key Infrastructure lets prefix owners publish Route Origin Authorizations binding prefix, maxLength, and authorized origin ASN.',
        'RTR delivery (TCP 323): relying-party validators (Routinator, StayRTR) verify ROA signatures and push Validated ROA Payloads (VRPs) to edge routers over RTR.',
        'ROV validation states: Valid (matches ASN and <= maxLength), Invalid (covered by a ROA but wrong ASN OR prefix exceeds maxLength — DROP), NotFound (no covering ROA — accept with lower preference).',
      ],
      code: {
        label: 'Router BGP RPKI Origin Validation Table',
        language: 'text',
        snippet: `ROA: 203.0.113.0/24  maxLength=24  origin=AS64512
-----------------------------------------------------------
Prefix              AS_PATH       ROV State   Action
203.0.113.0/24      64512         Valid       Prefer (+local-pref)
203.0.113.128/25    64512         Invalid     DROP (exceeds /24)
198.51.100.0/24     64555         NotFound    Accept (no ROA)`,
        output: 'Even with the right origin ASN, announcing /25 when maxLength is 24 yields Invalid.',
      },
      callout: {
        tone: 'warning',
        title: 'ROV Checks Origin Only',
        text: 'RPKI ROV does not validate intermediate hops in AS_PATH. Defending against path-spoofing leaks requires complementary mechanisms such as ASPA (AS Provider Authorization) or BGPsec.',
      },
    },
    {
      id: 's16-3',
      title: 'Zero Trust Architecture & SASE',
      summary: 'Zero Trust eliminates implicit "inside the office/VPN" network trust by authenticating every user, device, and request per application at the edge.',
      points: [
        'Problem with legacy VPNs: once a remote laptop clears a VPN gateway, castle-and-moat routing grants broad L3 access across internal subnets, amplifying ransomware blast radius.',
        'NIST SP 800-207 core: a Policy Decision Point (PDP) continuously checks identity, MFA, device posture, and risk before instructing a Policy Enforcement Point (PEP) to allow a single session.',
        'ZTNA application brokering: keeps internal apps dark to inbound internet scanners and connects verified users solely to named applications, never whole RFC 1918 networks.',
        'SASE convergence: merges SD-WAN connectivity with cloud-delivered security controls (SWG, CASB, FWaaS, DLP, ZTNA) at global PoPs close to users and branches.',
      ],
      callout: {
        tone: 'info',
        title: 'Identity Is the New Perimeter',
        text: 'IP addresses and VLAN IDs change dynamically across cloud autoscaling and remote work; cryptographic identity plus device posture stay anchored to the actual caller.',
      },
    },
    {
      id: 's16-4',
      title: 'Non-Human Identity (NHI) for Workloads & AI Agents',
      summary: 'Workloads and AI agents outnumber humans drastically—replace static API keys with short-lived SPIFFE cryptographic identities and explicit delegation chains.',
      points: [
        'The NHI explosion: service accounts, CI runners, OAuth apps, microservices, and autonomous AI agents often outnumber human employees 10:1 to 50:1+.',
        'Static key risk: long-lived bearer API keys embedded in .env files, repos, or agent prompts survive unnoticed and turn any leak or prompt injection into persistent compromise.',
        'SPIFFE / SPIRE identities: issues verifiable workload IDs (spiffe://trust-domain/ns/prod/sa/billing-agent) backed by short-lived X.509 SVIDs (mTLS certs rotated hourly) or JWT-SVIDs with zero static secrets on disk.',
        'Human-vs-agent delegation: use OAuth Token Exchange (RFC 8693) "on-behalf-of" claims so logs separately record both the human requester (sub) and the acting AI agent (act).',
      ],
      code: {
        label: 'Short-Lived AI-Agent SVID & Delegation Claim',
        language: 'json',
        snippet: `{
  "iss": "https://spire.acme.internal",
  "sub": "user:operator@example.org",
  "act": { "sub": "spiffe://acme.internal/agent/finance-reader" },
  "scope": "invoices:read",
  "cnf": { "x5t#S256": "8mK3...mTLS-cert-thumbprint" },
  "exp": 1766244900
}`,
        output: 'Token TTL is 15 minutes, bound to the agent mTLS certificate, and preserves the human operator as initiator.',
      },
    },
    {
      id: 's16-5',
      title: 'Scoping AI-Agent Permissions & Guardrails',
      summary: 'Sender-constrained short-lived tokens, egress allowlists, and human approvals contain indirect prompt injection and rogue tool-calling loops.',
      points: [
        'Prompt-injection reality: an AI agent reading external emails, PDFs, or tickets can be tricked into calling tools with attacker-chosen arguments.',
        'Sender-constrained tokens: bind access tokens to the agent mTLS private key (RFC 8705) or DPoP proof key (RFC 9449) so an exfiltrated token cannot be replayed from an attacker host.',
        'Least-privilege capability scoping: issue per-task read-only or single-resource scopes rather than standing admin:* service credentials shared across agents.',
        'Defense in depth: pair NHI controls with egress domain allowlists (approved LLM/API endpoints only), human-in-the-loop approval for destructive mutations (payments, IAM edits, drops), and immutable audit logs.',
      ],
      callout: {
        tone: 'warning',
        title: 'Never Grant Standing Admin to an Agent',
        text: 'Sharing one broad static token across multiple AI agents erases attribution and lets a single compromised prompt modify unrelated production systems.',
      },
    },
  ],
  quiz: [
    {
      id: 'q16-1',
      question: 'A ROA covers 203.0.113.0/24 with maxLength=24 and origin AS64512. What RPKI ROV state is assigned to an announcement of 203.0.113.128/25 from AS64512?',
      options: [
        'Valid, because the origin ASN matches AS64512.',
        'Invalid, because the prefix is covered by the ROA but its length (/25) exceeds maxLength (24).',
        'NotFound, because /25 is not an exact match for /24.',
        'Unknown, until BGPsec signs the TCP session.',
      ],
      correctIndex: 1,
      explanation: 'ROV marks a route Invalid whenever a covering ROA exists and either the origin ASN mismatches or the announced prefix length exceeds maxLength.',
    },
    {
      id: 'q16-2',
      question: 'Which BGP threat is NOT prevented by standard RPKI Route Origin Validation (ROV) alone?',
      options: [
        'An unauthorized ASN originating a customer /24 prefix.',
        'An accidental more-specific /25 leak violating a /24 maxLength ROA.',
        'Invalid origin announcements filtered at RTR-enabled peers.',
        'A forged intermediate AS_PATH spoofing the legitimate origin ASN at the end of the path.',
      ],
      correctIndex: 3,
      explanation: 'ROV validates only the origin ASN and prefix length, not the full AS_PATH sequence. ASPA and BGPsec address path-level manipulation.',
    },
    {
      id: 'q16-3',
      question: 'How does ZTNA fundamentally differ from a traditional L3 corporate VPN?',
      options: [
        'ZTNA brokers per-application access based on continuous identity and posture checks instead of placing users onto broad internal subnets.',
        'ZTNA disables TLS encryption to inspect packets faster.',
        'ZTNA exposes all internal databases on public IPv4 addresses.',
        'ZTNA eliminates the need for user authentication once on office Wi-Fi.',
      ],
      correctIndex: 0,
      explanation: 'Zero Trust replaces coarse subnet-level network access with identity-aware, application-scoped sessions evaluated per request.',
    },
    {
      id: 'q16-4',
      question: 'What primary security benefit do SPIFFE/SPIRE X.509 SVIDs provide for microservices and AI agents?',
      options: [
        'They extend API key lifetimes from 1 year to 10 years.',
        'They replace HTTPS with plaintext HTTP inside Kubernetes.',
        'They automatically issue and rotate short-lived cryptographic workload identities for mTLS, removing static secrets from disk and env vars.',
        'They allow agents to bypass RBAC policies during emergencies.',
      ],
      correctIndex: 2,
      explanation: 'SPIFFE/SPIRE attests workloads dynamically and rotates short-lived SVIDs automatically so there are no long-lived static credentials to leak.',
    },
    {
      id: 'q16-5',
      question: 'Why bind an AI agent OAuth token with mTLS (RFC 8705) or DPoP (RFC 9449)?',
      options: [
        'To compress large JSON tool payloads over UDP.',
        'To sender-constrain the token to the agent private key so an exfiltrated token cannot be replayed from another host.',
        'To let multiple agents share one static bearer token safely.',
        'To avoid registering redirect URIs in DNS.',
      ],
      correctIndex: 1,
      explanation: 'Proof-of-possession (mTLS or DPoP) requires the caller to prove possession of the bound private key, neutralizing stolen-token replay attacks.',
    },
    {
      id: 'q16-6',
      question: 'What should an audit log capture when an autonomous AI agent modifies a resource on behalf of a human user (RFC 8693)?',
      options: [
        'Only the cloud NAT Gateway public IP address.',
        'The plaintext user password for non-repudiation.',
        'Only a shared bot@company service account name.',
        'Both the delegating human subject identity and the distinct AI-agent NHI alongside the scoped tool action.',
      ],
      correctIndex: 3,
      explanation: 'RFC 8693 token exchange preserves both the human delegator (sub) and acting agent identity (act) so forensic audits stay unambiguous.',
    },
  ],
  challenge: {
    id: 'ch16',
    title: 'Audit RPKI Routes & an AI-Agent Access Policy',
    scenario: 'During a security review, you inspect an edge router BGP RPKI table alongside a production AI refund agent configuration. Determine the ROV status for Route B, the RTR transport port, and the certificate authentication mechanism needed to replace static bearer keys.',
    artifactLabel: 'edge-lon-01 RPKI Table & Agent NHI Spec',
    artifact: `=== Router edge-lon-01 BGP RPKI Table ===
ROA: 203.0.113.0/24  maxLength=24  origin=AS64512
Received Announcements:
  Route A: 203.0.113.0/24    AS_PATH: 64512       -> Status: Valid
  Route B: 203.0.113.128/25  AS_PATH: 64599 64512 -> Status: ???
  Route C: 198.51.100.0/24   AS_PATH: 64555       -> Status: NotFound

=== AI Agent Identity Config (prod) ===
agent_name: refund-bot
identity: spiffe://shop.internal/agent/refund-bot
auth_mode: static_bearer_api_key (expires: never)
scope: admin:*`,
    hint: 'Compare /25 against maxLength=24 for Route B, recall the standard TCP port for RPKI-to-Router (RTR), and name the mutual certificate protocol backed by X.509 SVIDs.',
    fields: [
      {
        id: 'f1',
        label: 'RPKI ROV status of Route B (valid, invalid, or notfound)',
        placeholder: 'e.g., invalid',
        match: ['invalid', 'Invalid', 'INVALID'],
      },
      {
        id: 'f2',
        label: 'Default TCP port used by RTR to deliver VRPs to routers',
        placeholder: 'e.g., 323',
        match: ['323'],
      },
      {
        id: 'f3',
        label: 'Short-lived mutual certificate auth mechanism replacing static bearer keys (abbr.)',
        placeholder: 'e.g., mTLS',
        match: ['mTLS', 'mtls', 'MTLS', 'mutual tls', 'svid'],
      },
    ],
  },
};
