export default {
  number: 19,
  slug: 'step19',
  title: 'PKI, Certificates & TLS 1.3 (0-RTT, mTLS)',
  preset: 'tls-mlkem',
  hasSubnetCalc: false,
  objectives: [
    'Verify X.509 certificate trust chains, SAN bindings, CT logs, and OCSP stapling.',
    'Trace TLS 1.3 1-RTT handshakes and prevent 0-RTT early-data replay attacks.',
    'Design mutual TLS (mTLS) authentication with strict identity authorization.',
  ],
  slides: [
    {
      id: 's19-1',
      title: 'X.509 Certificates & Trust Chains',
      summary: 'A TLS server proves identity by chaining its leaf certificate through intermediate CAs to a pre-trusted root.',
      points: [
        'SAN replaces CN: Modern clients validate hostnames strictly against Subject Alternative Name entries, ignoring Common Name.',
        'Critical extensions: Basic Constraints (CA:TRUE or FALSE), pathLenConstraint, Key Usage, and EKU (serverAuth, clientAuth) enforce role boundaries.',
        'Root vs Intermediate: Offline roots sit in HSMs inside OS/browser trust stores; online intermediates sign leaves to limit compromise blast radius.',
        'Chain transmission: Servers send leaf plus intermediates, never the root CA (clients already pin the root locally, so sending it wastes bytes).',
      ],
      code: {
        label: 'Inspect leaf certificate fields and extensions',
        language: 'bash',
        snippet: `openssl x509 -in server.pem -noout -subject -issuer -dates -ext subjectAltName,basicConstraints,extendedKeyUsage`,
        output: `subject=CN = api.opennet.example
issuer=C = US, O = OpenNet Trust, CN = OpenNet RSA Intermediate CA 2
notBefore=Oct  1 00:00:00 2026 GMT
notAfter=Dec 30 23:59:59 2026 GMT
X509v3 Subject Alternative Name:
    DNS:api.opennet.example, DNS:*.edge.opennet.example
X509v3 Basic Constraints: critical
    CA:FALSE
X509v3 Extended Key Usage:
    TLS Web Server Authentication`,
      },
    },
    {
      id: 's19-2',
      title: 'Certificate Transparency & OCSP Stapling',
      summary: 'Public append-only logs expose mis-issued certificates, while stapled OCSP responses report revocation without leaking client browsing.',
      points: [
        'Certificate Transparency (CT): RFC 6962 / RFC 9162 Merkle-tree logs record issued certificates; monitors alert domain owners on rogue certs.',
        'SCT delivery: CAs return Signed Certificate Timestamps proving log submission, delivered inside the cert, a TLS extension, or OCSP response.',
        'CRL and online OCSP flaws: CRLs bloat into megabytes, while live client OCSP queries add RTT latency and leak visited domains to the CA.',
        'OCSP stapling: The server periodically fetches a CA-signed status response and attaches it during the handshake; Must-Staple forbids omitting it.',
        'Short-lived certs: Issuing leaf certificates valid for days instead of a year shrinks the revocation exposure window even when stapling fails.',
      ],
      callout: {
        tone: 'warning',
        title: 'Soft-Fail Blindness',
        text: 'Most browsers soft-fail when an online OCSP responder times out — an active attacker blocking OCSP traffic can bypass revocation unless the certificate uses OCSP Must-Staple or short-lived lifetimes.',
      },
    },
    {
      id: 's19-3',
      title: 'TLS 1.3 1-RTT Handshake & Hardening',
      summary: 'TLS 1.3 (RFC 8446) strips legacy cryptography and completes a forward-secret authenticated handshake in one round trip.',
      points: [
        'Removed legacy features: Static RSA key exchange, SHA-1, MD5, RC4, 3DES, CBC mode, TLS compression, and renegotiation are eliminated.',
        'AEAD + PFS only: Every session uses ephemeral (EC)DHE key exchange with AES-128-GCM, AES-256-GCM, or ChaCha20-Poly1305.',
        '1-RTT flight 1: ClientHello guesses a group (such as X25519) and sends key_share, supported_versions, and signature_algorithms upfront.',
        '1-RTT flight 2: Server sends ServerHello (key_share) then immediately encrypts EncryptedExtensions, Certificate, CertificateVerify, and Finished.',
        'Downstream privacy: Everything after ServerHello — including the server certificate and SAN identity — is encrypted on the wire.',
      ],
      code: {
        label: 'Verify TLS 1.3 negotiation, chain, and OCSP staple',
        language: 'bash',
        snippet: `openssl s_client -connect api.opennet.example:443 -tls1_3 -status -servername api.opennet.example </dev/null | grep -E "Protocol|Cipher|Verify return|OCSP Response Status"`,
        output: `OCSP Response Status: successful (0x0)
Protocol  : TLSv1.3
Cipher    : TLS_AES_256_GCM_SHA384
Verify return code: 0 (ok)`,
      },
    },
    {
      id: 's19-4',
      title: '0-RTT Early Data & Replay Attacks',
      summary: 'TLS 1.3 0-RTT cuts latency for returning clients using a cached PSK, but introduces replay risk and weaker forward secrecy.',
      points: [
        'PSK resumption: A prior session issues a NewSessionTicket; on reconnect, the client encrypts early_data directly inside the first flight.',
        'Replay vulnerability: An on-path attacker can capture the ClientHello and early_data and resend it to trigger duplicate server actions.',
        'Forward secrecy gap: Early data is encrypted under the ticket PSK, not a fresh ephemeral DH exchange, until the handshake completes.',
        'Safe server rules: Allow 0-RTT strictly on idempotent requests with no side effects, and reject unsafe methods with HTTP 425 Too Early.',
        'Anti-replay controls: Enforce short ticket age windows, single-use tickets, and edge replay caches across anycast points of presence.',
      ],
      callout: {
        tone: 'warning',
        title: 'Never Send State-Changing Writes in 0-RTT',
        text: 'Even a GET endpoint that increments a counter, redeems a coupon, or mutates state is unsafe over 0-RTT; return HTTP 425 Too Early so the client retries after the 1-RTT handshake finishes.',
      },
    },
    {
      id: 's19-5',
      title: 'Mutual TLS (mTLS) in Zero-Trust Systems',
      summary: 'mTLS authenticates both endpoints cryptographically, binding workload identity to every encrypted connection.',
      points: [
        'Handshake extension: Server sends encrypted CertificateRequest; client replies with Certificate and CertificateVerify proving private-key possession.',
        'Service mesh usage: Platforms like SPIFFE/SPIRE automate short-lived X.509 SVIDs so microservices rotate credentials without human intervention.',
        'Authorization rule: Always validate the client SAN URI or DNS allowlist on the server — trusting any cert signed by the internal CA breaks least privilege.',
        'Failure diagnostics: Pinpoint whether a failure came from an expired leaf, missing client key usage (clientAuth), untrusted CA bundle, or clock skew.',
      ],
      callout: {
        tone: 'tip',
        title: 'Separate Server and Client CAs',
        text: 'Issuing mTLS client certificates from a dedicated internal CA ensures a leaked web-server issuer or misconfigured public trust store can never mint API client credentials.',
      },
    },
  ],
  quiz: [
    {
      id: 'q19-1',
      question: 'Which certificate component should a TLS server send alongside its leaf certificate so clients can build the trust path without wasting bytes?',
      options: [
        'Its private key wrapped in PKCS#12',
        'A duplicate copy of the self-signed Root CA certificate',
        'The Intermediate CA certificate(s) linking leaf to root',
        'The Certificate Signing Request (CSR)',
      ],
      correctIndex: 2,
      explanation: 'Clients already store Root CAs locally; the server supplies the leaf plus any Intermediate CA certificates needed to chain up to that root.',
    },
    {
      id: 'q19-2',
      question: 'What primary advantage does OCSP stapling provide over clients contacting the CA OCSP responder directly?',
      options: [
        'Eliminates extra client lookup latency and avoids leaking visited domains to the CA',
        'Removes the need for TLS certificates to carry expiration dates',
        'Allows servers to sign their own certificates without a CA',
        'Encrypts HTTP headers before ClientHello is sent',
      ],
      correctIndex: 0,
      explanation: 'With OCSP stapling, the server caches and delivers the CA-signed status inside the TLS handshake, protecting client privacy and saving round trips.',
    },
    {
      id: 'q19-3',
      question: 'Why did TLS 1.3 remove static RSA key exchange?',
      options: [
        'RSA certificates cannot carry Subject Alternative Names',
        'Static RSA exceeded Ethernet 1500-byte MTU frames',
        'AEAD ciphers cannot encrypt data after an RSA handshake',
        'Compromising the server private key decrypts all past recorded traffic (no forward secrecy)',
      ],
      correctIndex: 3,
      explanation: 'Static RSA lacks Perfect Forward Secrecy; TLS 1.3 mandates ephemeral (EC)DHE key exchange so a later key leak cannot expose earlier sessions.',
    },
    {
      id: 'q19-4',
      question: 'Which HTTP status code should an origin return when rejecting a non-idempotent request sent inside TLS 1.3 0-RTT early data?',
      options: [
        '403 Forbidden',
        '425 Too Early',
        '429 Too Many Requests',
        '505 HTTP Version Not Supported',
      ],
      correctIndex: 1,
      explanation: 'HTTP 425 Too Early tells the client the server declined to process early data due to replay risk and the request should be retried after 1-RTT completes.',
    },
    {
      id: 'q19-5',
      question: 'During mutual TLS (mTLS), which handshake message proves the client actually possesses the private key matching its presented certificate?',
      options: [
        'CertificateVerify',
        'ServerHello',
        'NewSessionTicket',
        'EncryptedExtensions',
      ],
      correctIndex: 0,
      explanation: 'The client signs a transcript hash with its private key inside CertificateVerify; without it, an attacker could replay a public client certificate.',
    },
    {
      id: 'q19-6',
      question: 'An internal mTLS gateway checks only that the client certificate chains to the company Root CA. What critical security flaw remains?',
      options: [
        'TLS 1.3 refuses to negotiate AES-256-GCM under internal roots',
        'Certificate Transparency rejects private RFC 1918 SANs',
        'Any compromised workload with a valid internal cert can impersonate privileged services without SAN authorization',
        'OCSP stapling disables client private-key verification',
      ],
      correctIndex: 2,
      explanation: 'Authentication via CA chain proves membership, not permission. Gateways must enforce explicit allowlists on the client SAN URI, DNS, or SPIFFE ID.',
    },
  ],
  challenge: {
    id: 'ch19',
    title: 'TLS 1.3 Chain, 0-RTT & mTLS Triage',
    scenario: 'Audit the incident transcript below captured during a rollout of a new payment API gateway. Identify the missing certificate chain piece, the correct HTTP status code to block replayed early data, and the mTLS handshake proof message.',
    artifactLabel: 'tls-incident-bundle.log',
    artifact: `--- openssl s_client -connect pay.opennet.example:443 -tls1_3 ---
depth=0 CN = pay.opennet.example
verify error:num=20:unable to get local issuer certificate
issuer=C = US, O = OpenNet Trust, CN = OpenNet Edge Interm CA 4
Server sent: 1 certificate(s) [leaf only]

--- edge-proxy access.log ---
2026-12-20T14:02:11Z POST /v1/payouts early_data=true replay_suspected=true -> action=REJECT

--- mTLS handshake summary ---
S -> C: {EncryptedExtensions} {CertificateRequest} {Certificate} {CertificateVerify} {Finished}
C -> S: {Certificate} {<MISSING_PROOF_MSG>} {Finished}`,
    hint: 'A leaf-only bundle omits the intermediate CA; unsafe 0-RTT requests receive HTTP 425; mTLS clients sign the transcript in CertificateVerify.',
    fields: [
      {
        id: 'f1',
        label: 'Missing certificate type causing verify error:num=20',
        placeholder: 'e.g. intermediate CA',
        match: ['intermediate', 'intermediate ca', 'intermediate certificate', 'intermediate cert'],
      },
      {
        id: 'f2',
        label: 'HTTP status code to return for rejected 0-RTT POST',
        placeholder: 'e.g. 425',
        match: ['425', '425 too early'],
      },
      {
        id: 'f3',
        label: 'TLS 1.3 handshake message proving client private-key possession',
        placeholder: 'e.g. CertificateVerify',
        match: ['certificateverify', 'certificate verify'],
      },
    ],
  },
};
