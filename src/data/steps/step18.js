export default {
  number: 18,
  slug: 'step18',
  title: 'Cryptography: Symmetric, Asymmetric & Hashing',
  preset: 'tls-mlkem',
  hasSubnetCalc: false,
  objectives: [
    'Select modern AEAD symmetric ciphers (AES-256-GCM, ChaCha20-Poly1305) and prevent catastrophic nonce reuse.',
    'Differentiate ECDH/X25519 key exchange from Ed25519/ECDSA signatures and legacy RSA.',
    'Apply SHA-256, HMAC, HKDF, and memory-hard password KDFs (Argon2id) properly without mixing roles.',
  ],
  slides: [
    {
      id: 's18-1',
      title: 'Symmetric Encryption & Modern AEAD',
      summary: 'AEAD ciphers encrypt bulk data at wire speed while simultaneously authenticating ciphertext and cleartext headers in a single pass.',
      points: [
        'Why legacy modes failed: ECB leaks plaintext block patterns identically, and unauthenticated CBC suffered padding-oracle exploits (POODLE, Lucky13).',
        'AEAD advantage: Authenticated Encryption with Associated Data gives confidentiality, integrity, and authenticity over both ciphertext and unencrypted metadata headers (AAD) such as packet headers.',
        'AES-256-GCM: industry standard delivering multi-Gbps throughput on x86/ARM CPUs equipped with hardware AES-NI and carry-less multiply instructions.',
        'ChaCha20-Poly1305: constant-time software AEAD favored on mobile/IoT ARM devices lacking AES acceleration, eliminating cache-timing side channels.',
      ],
      preset: 'tls-mlkem',
      code: {
        label: 'AES-256-GCM Authenticated Encryption (Python)',
        language: 'python',
        snippet: `import os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

key   = AESGCM.generate_key(bit_length=256)
nonce = os.urandom(12)               # Unique 96-bit nonce per message!
aad   = b"hdr:v2:stream=41"          # Authenticated, NOT encrypted
ct    = AESGCM(key).encrypt(nonce, b"secret telemetry", aad)`,
        output: 'Output appends a 16-byte authentication tag; flipping 1 bit in ct or aad raises InvalidTag.',
      },
    },
    {
      id: 's18-2',
      title: 'The Nonce Reuse Disaster',
      summary: 'A nonce is public but must never repeat under the same symmetric key; repeating one in AES-GCM leaks plaintext differences and breaks forgery protection.',
      points: [
        'Confidentiality collapse: stream-like CTR/GCM XORs a keystream derived from (key, nonce); reusing the pair yields C1 XOR C2 = P1 XOR P2, exposing overlapping plaintext structure instantly.',
        'GHASH Forbidden Attack: reusing a nonce in AES-GCM lets an attacker solve polynomial equations to recover the authentication subkey H and forge arbitrary valid tags.',
        'Safe TLS 1.3 design: XORs a static per-key IV with a strictly monotonic 64-bit record sequence number, guaranteeing zero nonce collisions without transmitting nonces on the wire.',
        'Random-safe alternatives: if stateless random nonces are required across huge volumes, choose XChaCha20-Poly1305 (192-bit nonce) or nonce-misuse-resistant AES-GCM-SIV.',
      ],
      callout: {
        tone: 'warning',
        title: 'Never Hardcode or Reset Nonces on Reboot',
        text: 'If a counter resets to 0 after a crash while reusing a persisted static key, every new packet immediately repeats (key, nonce) and shatters both confidentiality and authenticity.',
      },
    },
    {
      id: 's18-3',
      title: 'Asymmetric Key Exchange: ECDH & X25519',
      summary: 'Diffie-Hellman lets strangers derive a shared symmetric key over an eavesdropped wire, while ephemeral keys deliver Perfect Forward Secrecy.',
      points: [
        'Why asymmetric + symmetric combine: public-key math is far too slow for bulk streams, so protocols run key exchange once to derive a fast symmetric AEAD key.',
        'X25519 (Curve25519 ECDH): uses compact 32-byte public keys (~128-bit classical security) with fast constant-time scalar multiplication free of common curve pitfalls.',
        'Perfect Forward Secrecy (ECDHE): generating fresh ephemeral keypairs per session ensures compromising a server long-term private key later cannot decrypt previously recorded pcaps.',
        'Post-quantum hybrid step: TLS 1.3 increasingly pairs X25519 with ML-KEM (X25519MLKEM768) to defeat "harvest now, decrypt later" quantum adversaries.',
      ],
      code: {
        label: 'X25519 Key Exchange + HKDF Derivation (Python)',
        language: 'python',
        snippet: `from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes

shared = my_priv.exchange(peer_pub)  # Never use raw DH output directly!
sym_key = HKDF(
    algorithm=hashes.SHA256(), length=32, salt=None, info=b"app-v2-key"
).derive(shared)`,
        output: 'HKDF whitens biased DH bits into a uniform 256-bit key ready for AES-256-GCM.',
      },
    },
    {
      id: 's18-4',
      title: 'Digital Signatures: Ed25519 vs ECDSA vs RSA',
      summary: 'Key exchange alone cannot stop an active MITM; digital signatures bind public keys and messages to a verifiable private signing key.',
      points: [
        'Where signatures live: X.509 TLS certificates, SSH host/user auth, JWTs, RPKI ROAs, software updates, and signed Git commits.',
        'RSA-2048/3072: legacy workhorse based on integer factorization; large keys and slower signing mean new designs favor elliptic curves.',
        'ECDSA (P-256): compact and widely supported in enterprise PKI/HSMs, yet catastrophic if its per-signature random nonce k ever repeats (exposing the private key, as in the 2010 PS3 hack).',
        'Ed25519 (EdDSA): derives deterministic nonces internally, produces fast constant-time 64-byte signatures with 32-byte keys, and removes random-k footguns completely.',
      ],
      callout: {
        tone: 'tip',
        title: 'Do Not Confuse X25519 and Ed25519',
        text: 'Both live on Curve25519 variants, yet they serve opposite jobs: X25519 performs Diffie-Hellman key agreement, while Ed25519 creates and verifies digital signatures.',
      },
    },
    {
      id: 's18-5',
      title: 'Hashing, HMAC, HKDF & Password KDFs',
      summary: 'Pick the right digest primitive for its job: SHA-256 for integrity, HMAC for keyed authentication, HKDF for key derivation, and Argon2id for passwords.',
      points: [
        'Cryptographic hashes: SHA-256, SHA-3, and BLAKE3 produce fixed-size one-way digests with collision resistance; MD5 and SHA-1 are collision-broken and banned from signatures/certs.',
        'HMAC-SHA256: wraps a secret key with SHA-256 in a double-hash construction that neutralizes Merkle-Damgard length-extension attacks affecting naive SHA256(secret || msg).',
        'HKDF: extracts entropy from Diffie-Hellman secrets and expands independent client/server encryption keys with domain-separation info strings.',
        'Password hashing: raw SHA-256 runs at billions/sec on GPUs; store passwords strictly with memory-hard KDFs like Argon2id (preferred), scrypt, or bcrypt plus a unique per-user random salt.',
      ],
      code: {
        label: 'Primitive Selection Quick Reference',
        language: 'text',
        snippet: `File integrity checksum     -> SHA-256 / BLAKE3
Webhook / API signing       -> HMAC-SHA256 (constant-time compare!)
Deriving keys from ECDH     -> HKDF-SHA256
Storing user passwords      -> Argon2id + unique random salt
Symmetric packet encryption -> AES-256-GCM or ChaCha20-Poly1305`,
        output: 'Example: openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" payload.json',
      },
    },
  ],
  quiz: [
    {
      id: 'q18-1',
      question: 'What security capability does an AEAD cipher (like AES-256-GCM) provide beyond confidentiality alone?',
      options: [
        'Automatic public-key certificate issuance over DNS.',
        'Built-in compression to shrink TLS packets.',
        'Immunity to weak or reused human passwords.',
        'Authenticated integrity over both the ciphertext and unencrypted Associated Data (AAD) headers in one pass.',
      ],
      correctIndex: 3,
      explanation: 'AEAD computes an authentication tag protecting both the encrypted payload and cleartext AAD metadata (such as packet headers or sequence numbers).',
    },
    {
      id: 'q18-2',
      question: 'Why is reusing the same (key, nonce) pair in AES-256-GCM catastrophic?',
      options: [
        'It only slightly slows down encryption throughput.',
        'It reveals plaintext XOR differences (C1 XOR C2 = P1 XOR P2) and enables GHASH subkey recovery to forge valid tags.',
        'It forces the peer to downgrade from IPv6 to IPv4.',
        'It silently switches the algorithm to SHA-256.',
      ],
      correctIndex: 1,
      explanation: 'Nonce reuse repeats the CTR keystream (breaking confidentiality) and exposes algebraic equations allowing attackers to recover the GHASH key and forge messages.',
    },
    {
      id: 'q18-3',
      question: 'How do X25519 and Ed25519 differ in practice?',
      options: [
        'X25519 performs Diffie-Hellman key exchange, while Ed25519 creates and verifies digital signatures.',
        'X25519 hashes passwords, while Ed25519 encrypts hard drives.',
        'Ed25519 is an obsolete MD5 replacement, while X25519 is a block cipher.',
        'They are identical interchangeable aliases in TLS 1.3.',
      ],
      correctIndex: 0,
      explanation: 'Although both use Curve25519 math, X25519 derives shared secrets (ECDH) and Ed25519 performs EdDSA digital signatures.',
    },
    {
      id: 'q18-4',
      question: 'Why does Ed25519 eliminate a major operational footgun present in traditional ECDSA implementations?',
      options: [
        'Ed25519 allows sharing private keys safely across public servers.',
        'Ed25519 requires no hashing of any message data.',
        'Ed25519 generates deterministic per-message nonces internally, preventing weak-RNG nonce reuse from leaking the private key.',
        'Ed25519 produces encrypted ciphertexts instead of signatures.',
      ],
      correctIndex: 2,
      explanation: 'Repeating the random k nonce in ECDSA leaks the signer private key mathematically; Ed25519 derives nonces deterministically to prevent that entire class of bug.',
    },
    {
      id: 'q18-5',
      question: 'Why must webhooks use HMAC-SHA256 instead of naive SHA256(secret + body)?',
      options: [
        'SHA-256 cannot hash strings longer than 64 bytes.',
        'HMAC-SHA256 prevents length-extension attacks against Merkle-Damgard hash functions like SHA-256.',
        'HMAC-SHA256 encrypts the webhook body confidentially.',
        'Naive SHA-256 always outputs 128-bit digests.',
      ],
      correctIndex: 1,
      explanation: 'Merkle-Damgard hashes let attackers extend SHA256(secret || msg) to forge valid tags for longer payloads without knowing the secret; HMAC prevents this construction flaw.',
    },
    {
      id: 'q18-6',
      question: 'Which algorithm is best suited for storing user passwords in an authentication database?',
      options: [
        'Unsalted SHA-256',
        'AES-256-GCM with a hardcoded nonce',
        'HMAC-MD5 with a global static key',
        'Argon2id with a unique random salt per user',
      ],
      correctIndex: 3,
      explanation: 'Argon2id is a modern memory-hard password KDF that resists GPU/ASIC brute-force cracking, while unique per-user salts defeat rainbow tables and identical-password detection.',
    },
  ],
  challenge: {
    id: 'ch18',
    title: 'Audit a Broken Crypto Design',
    scenario: 'Before launch, security reviews telemetry-gateway v2.1 and flags five cryptographic mistakes. Identify the AES-GCM value that must never repeat, the AEAD cipher suited for ARM clients without AES-NI, and the memory-hard password hash required.',
    artifactLabel: 'telemetry-gateway v2.1 Security Audit Notes',
    artifact: `Service: telemetry-gateway v2.1
1. Bulk cipher: AES-256-GCM with hardcoded 96-bit nonce = 0x00..00 for every packet
2. Key exchange: Raw X25519 shared secret fed straight into AES key (no HKDF)
3. Webhook auth: naive SHA1(secret + body)
4. User password store: unsalted SHA-256
5. Edge ARM clients: CPUs lack AES-NI hardware acceleration`,
    hint: 'Recall the public per-message parameter that destroys GCM when repeated, the mobile-friendly software AEAD paired with Poly1305, and the preferred memory-hard password hashing winner.',
    fields: [
      {
        id: 'f1',
        label: 'AES-256-GCM parameter (finding 1) that must NEVER repeat under the same key',
        placeholder: 'e.g., nonce',
        match: ['nonce', 'iv', 'nonce/iv', 'Nonce'],
      },
      {
        id: 'f2',
        label: 'AEAD cipher ideal for ARM CPUs lacking AES-NI (finding 5)',
        placeholder: 'e.g., ChaCha20-Poly1305',
        match: ['ChaCha20-Poly1305', 'chacha20-poly1305', 'chacha20', 'XChaCha20-Poly1305', 'xchacha20-poly1305'],
      },
      {
        id: 'f3',
        label: 'Memory-hard password KDF to replace unsalted SHA-256 (finding 4)',
        placeholder: 'e.g., Argon2id',
        match: ['Argon2id', 'argon2id', 'argon2'],
      },
    ],
  },
};
