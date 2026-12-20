export default {
  number: 20,
  slug: 'step20',
  title: 'Post-Quantum Networking (ML-KEM & ML-DSA)',
  preset: 'tls-mlkem',
  hasSubnetCalc: false,
  objectives: [
    'Contrast Shor and Grover impacts and explain Harvest-Now-Decrypt-Later urgency.',
    'Calculate NIST FIPS 203 ML-KEM-768, hybrid X25519MLKEM768, and FIPS 204 ML-DSA wire sizes.',
    'Mitigate MTU fragmentation, middlebox intolerance, and crypto-agility bottlenecks.',
  ],
  slides: [
    {
      id: 's20-1',
      title: 'Quantum Threat Model: Shor, Grover & HNDL',
      summary: 'A cryptographically relevant quantum computer breaks today’s public-key math entirely while only shrinking symmetric key margins.',
      points: [
        'Shor’s algorithm: Solves integer factorization and elliptic-curve discrete log in polynomial time, breaking RSA, DH, ECDH/X25519, ECDSA, and Ed25519.',
        'Grover’s algorithm: Offers a quadratic speedup on brute-force search — AES-128 drops toward ~64-bit quantum security while AES-256 retains ~128-bit strength.',
        'Harvest-Now-Decrypt-Later: Adversaries record encrypted TLS 1.3, VPN, and SSH traffic today to decrypt retroactively once quantum hardware matures.',
        'Why KEMs go first: A future quantum attacker cannot retroactively forge past session authentication, but can decrypt archived classical key exchanges.',
      ],
      callout: {
        tone: 'warning',
        title: 'Symmetric Crypto Survives With Larger Keys',
        text: 'Doubling symmetric key size to AES-256 and keeping strong hashes (SHA-256/SHA-384) counters Grover-class attacks; asymmetric key exchange and signatures require complete algorithm replacement.',
      },
    },
    {
      id: 's20-2',
      title: 'NIST FIPS 203: ML-KEM (Module-Lattice KEM)',
      summary: 'ML-KEM, standardized from CRYSTALS-Kyber in August 2024, replaces ECDH with fast lattice-based key encapsulation.',
      points: [
        'Three operations: KeyGen outputs encapsulation key (ek) and decapsulation key (dk); Encaps generates ciphertext (ct) + 32 B shared secret; Decaps recovers the 32 B secret.',
        'Parameter sets: ML-KEM-512 (Cat 1), ML-KEM-768 (Cat 3 — primary TLS/SSH default), and ML-KEM-1024 (Cat 5).',
        'ML-KEM-768 sizes: Encapsulation key is 1184 B, decapsulation key is 2400 B, ciphertext is 1088 B, and shared secret is 32 B.',
        'Speed vs bytes: Lattice operations are often faster than X25519 on modern CPUs, so the engineering hurdle is packet size rather than CPU latency.',
      ],
      code: {
        label: 'Key encapsulation byte comparison (TLS 1.3 wire shares)',
        language: 'text',
        snippet: `Algorithm        | Client share | Server share | Shared secret
-----------------+--------------+--------------+--------------
X25519           |       32 B   |       32 B   |       32 B
ML-KEM-512       |      800 B   |      768 B   |       32 B
ML-KEM-768       |     1184 B   |     1088 B   |       32 B
ML-KEM-1024      |     1568 B   |     1568 B   |       32 B`,
      },
    },
    {
      id: 's20-3',
      title: 'Hybrid X25519MLKEM768 & MTU Realities',
      summary: 'Pairing classical X25519 with ML-KEM-768 guarantees confidentiality if either primitive remains unbroken — but pushes ClientHello past one Ethernet packet.',
      points: [
        'ClientHello key_share: ML-KEM-768 encapsulation key (1184 B) followed by X25519 pubkey (32 B) totals 1216 bytes.',
        'ServerHello key_share: ML-KEM-768 ciphertext (1088 B) followed by X25519 pubkey (32 B) totals 1120 bytes.',
        'Hybrid secret: Both 32-byte shared secrets concatenate (64 B) into the TLS 1.3 HKDF key schedule — breaking TLS requires breaking both algorithms.',
        'TCP segmentation risk: With SNI and extensions, ClientHello grows to ~1500–1700 B, exceeding a 1460 B IPv4 TCP MSS and splitting into two segments.',
        'Middlebox & QUIC impact: Rigid DPI firewalls drop multi-segment ClientHellos; QUIC servers must respect the 3× anti-amplification cap before address validation.',
      ],
      callout: {
        tone: 'info',
        title: 'Wire Ordering Note',
        text: 'In the IETF hybrid X25519MLKEM768 named group, ML-KEM-768 bytes appear first and X25519 bytes follow — reversing the layout used by earlier Kyber test drafts.',
      },
    },
    {
      id: 's20-4',
      title: 'Post-Quantum Signatures: ML-DSA & SLH-DSA',
      summary: 'FIPS 204 (ML-DSA) and FIPS 205 (SLH-DSA) harden certificates, firmware, and DNSSEC, at a steep bandwidth cost.',
      points: [
        'ML-DSA (FIPS 204): Module-lattice signatures derived from CRYSTALS-Dilithium — fast signing and verification with kilobyte-scale artifacts.',
        'ML-DSA-65 footprint: 1952 B public key and 3309 B signature, dwarfing Ed25519 (32 B public key and 64 B signature).',
        'Chain amplification: Leaf + intermediate certificates signed with ML-DSA balloon TLS auth flights from ~3 KB to 15–20+ KB.',
        'Protocol pinch points: DNSSEC UDP fragmentation, BGPSEC update sizes, and IoT RAM budgets strain under full PQ certificate chains.',
        'SLH-DSA (FIPS 205): Stateless hash-based signatures offer a conservative fallback with larger signatures (~8–50 KB) suited for roots and firmware.',
      ],
      code: {
        label: 'Standardized PQ signature byte sizes',
        language: 'text',
        snippet: `Algorithm   | Standard | Security Cat | Public key | Signature
------------+----------+--------------+------------+----------
Ed25519     | Classical| ~128-bit     |       32 B |      64 B
ML-DSA-44   | FIPS 204 | Category 2   |     1312 B |    2420 B
ML-DSA-65   | FIPS 204 | Category 3   |     1952 B |    3309 B
ML-DSA-87   | FIPS 204 | Category 5   |     2592 B |    4627 B`,
      },
    },
    {
      id: 's20-5',
      title: 'Crypto-Agility & Safe Rollout Strategy',
      summary: 'Preparing networks for PQC means eliminating brittle assumptions about key sizes, algorithms, and single-packet handshakes.',
      points: [
        'CBOM inventory: Build a Cryptographic Bill of Materials mapping every TLS terminator, SSH daemon, VPN, database, and signing HSM.',
        'Kill fixed buffers: Replace hardcoded 64-byte signature slots, 256-byte key columns, and single-packet ClientHello parsers in proxies and DPI boxes.',
        'Hybrid-first rollout: Enable X25519MLKEM768 alongside X25519 fallback, monitoring TCP retransmissions and handshake timeouts by ASN.',
        'Root longevity first: Prioritize firmware signing and long-lived PKI roots with FIPS 204/205, since hardware deployed today may live 15+ years.',
      ],
      callout: {
        tone: 'tip',
        title: 'Test Multi-Segment ClientHellos Early',
        text: 'Before flipping on hybrid PQC across production load balancers, run synthetic handshakes from external networks to catch legacy firewalls that stall on segmented TLS records.',
      },
    },
  ],
  quiz: [
    {
      id: 'q20-1',
      question: 'Why are post-quantum Key Encapsulation Mechanisms (KEMs) generally prioritized ahead of post-quantum TLS leaf signatures?',
      options: [
        'ML-KEM produces smaller keys than classical X25519',
        'Harvest-Now-Decrypt-Later lets attackers decrypt archived classical key exchanges once quantum computers arrive',
        'Grover’s algorithm completely breaks SHA-256 signatures today',
        'TLS 1.3 forbids switching signature algorithms during deployment',
      ],
      correctIndex: 1,
      explanation: 'Confidentiality of traffic recorded today depends on the key exchange staying unbroken forever, whereas a future forgery cannot retroactively alter a completed past session.',
    },
    {
      id: 'q20-2',
      question: 'How does Grover’s algorithm affect symmetric encryption such as AES-256?',
      options: [
        'It breaks AES-256 in polynomial time just like Shor breaks RSA',
        'It reduces AES-256 to 32-bit security',
        'It has zero effect on symmetric key search',
        'It provides a quadratic speedup, leaving AES-256 with roughly 128-bit quantum security',
      ],
      correctIndex: 3,
      explanation: 'Grover’s square-root speedup roughly halves brute-force key margins, so moving from AES-128 to AES-256 preserves ~128-bit security.',
    },
    {
      id: 'q20-3',
      question: 'What is the exact payload size of the ClientHello key_share for hybrid X25519MLKEM768?',
      options: [
        '1216 bytes (1184 B ML-KEM-768 + 32 B X25519)',
        '1120 bytes (1088 B ML-KEM-768 + 32 B X25519)',
        '1568 bytes (1536 B ML-KEM-768 + 32 B X25519)',
        '64 bytes (32 B ML-KEM-768 + 32 B X25519)',
      ],
      correctIndex: 0,
      explanation: 'The client transmits its ML-KEM-768 encapsulation key (1184 B) plus its X25519 public key (32 B), totaling 1216 bytes.',
    },
    {
      id: 'q20-4',
      question: 'What network issue commonly surfaces when turning on X25519MLKEM768 on public TLS endpoints?',
      options: [
        'TLS 1.3 downgrades automatically to SSLv3',
        'DNS TTLs drop to zero on all AAAA records',
        'ClientHello exceeds one TCP MSS (~1460 B) and splits across two segments, exposing middlebox bugs',
        'TCP sequence numbers wrap around mid-handshake',
      ],
      correctIndex: 2,
      explanation: 'Adding 1184 bytes pushes ClientHello past a single Ethernet packet; brittle firewalls that expect the entire ClientHello in packet 1 may drop or stall the connection.',
    },
    {
      id: 'q20-5',
      question: 'Which NIST standard defines ML-DSA, the module-lattice digital signature algorithm derived from CRYSTALS-Dilithium?',
      options: [
        'FIPS 203',
        'FIPS 204',
        'FIPS 205',
        'FIPS 140-3',
      ],
      correctIndex: 1,
      explanation: 'FIPS 203 specifies ML-KEM, FIPS 204 specifies ML-DSA, and FIPS 205 specifies the stateless hash-based SLH-DSA signature standard.',
    },
    {
      id: 'q20-6',
      question: 'Compared to an Ed25519 signature (64 bytes), how large is an ML-DSA-65 signature?',
      options: [
        '256 bytes',
        '1088 bytes',
        '1952 bytes',
        '3309 bytes',
      ],
      correctIndex: 3,
      explanation: 'ML-DSA-65 uses a 1952-byte public key and a 3309-byte signature — over 50× larger than Ed25519, inflating certificate chains dramatically.',
    },
  ],
  challenge: {
    id: 'ch20',
    title: 'Hybrid PQC Wire-Budget Audit',
    scenario: 'Your network team is sizing load balancers, middleboxes, and certificate chains for a FIPS 203 / FIPS 204 migration using X25519MLKEM768 and ML-DSA-65. Complete the exact byte counts and standard identifier from the packet budget below.',
    artifactLabel: 'pqc-sizing-worksheet.txt',
    artifact: `Classical X25519 pubkey:           32 bytes
ML-KEM-768 encapsulation key (ek): 1184 bytes
ML-KEM-768 ciphertext (ct):        1088 bytes
ML-KEM-768 shared secret (ss):     32 bytes

Hybrid named group: X25519MLKEM768
  ClientHello key_share = ek + X25519_pk = <CLIENT_BYTES> bytes
  ServerHello key_share = ct + X25519_pk = <SERVER_BYTES> bytes

Planned leaf certificate signature: ML-DSA-65 (FIPS 204)
  Public key: 1952 bytes
  Signature:  <MLDSA65_SIG_BYTES> bytes`,
    hint: 'Add 32 B X25519 to 1184 B (ClientHello) and 1088 B (ServerHello). ML-DSA-65 signatures are 3309 bytes; ML-KEM is NIST FIPS 203.',
    fields: [
      {
        id: 'f1',
        label: 'Total ClientHello X25519MLKEM768 key_share size (bytes)',
        placeholder: 'e.g. 1216',
        match: ['1216', '1216 bytes', '1216b'],
      },
      {
        id: 'f2',
        label: 'Total ServerHello X25519MLKEM768 key_share size (bytes)',
        placeholder: 'e.g. 1120',
        match: ['1120', '1120 bytes', '1120b'],
      },
      {
        id: 'f3',
        label: 'ML-DSA-65 signature size (bytes)',
        placeholder: 'e.g. 3309',
        match: ['3309', '3309 bytes', '3309b'],
      },
      {
        id: 'f4',
        label: 'NIST FIPS standard number for ML-KEM',
        placeholder: 'e.g. FIPS 203',
        match: ['fips 203', 'fips203', '203'],
      },
    ],
  },
};
