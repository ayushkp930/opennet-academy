/**
 * 9 Interactive PacketFlowAnimator presets with strict semantic neon coding:
 *   Cyan   #22D3EE = TCP / HTTP / QUIC data
 *   Violet #A855F7 = GossipSub / DHT / PQC / TLS
 *   Mint   #34D399 = ACK / Verified / Reply / Delivered
 *   Amber  #FBBF24 = Drop / Retransmit / Broadcast / Threat
 */
export const PACKET_FLOW_PRESETS = {
  'osi-encapsulation': {
    id: 'osi-encapsulation',
    title: 'OSI Encapsulation & Decapsulation',
    subtitle: 'Data wrapped down L7→L1, switched at L2, routed at L3 (TTL−1), unwrapped at destination.',
    nodes: [
      { label: 'Client', sub: '10.0.1.10', x: 76, color: '#22D3EE' },
      { label: 'Switch', sub: 'L2 CAM', x: 248, color: '#FBBF24' },
      { label: 'Router', sub: 'L3 GW', x: 420, color: '#A855F7' },
      { label: 'Server', sub: '93.184.216.34', x: 592, color: '#34D399' },
    ],
    steps: [
      { from: 0, to: 0, label: 'Wrap Headers', pdu: 'Eth|IP|TCP|Data', color: '#22D3EE', info: 'Client encapsulates HTTP data inside TCP segment, IPv4 packet (TTL=64), and Ethernet frame + FCS.', headers: { Layer: 'L7→L2', Src: '10.0.1.10:51240', Dst: '93.184.216.34:443', TTL: '64', FCS: 'Added' } },
      { from: 0, to: 1, label: 'Frame TX', pdu: 'MAC A → GW', color: '#22D3EE', info: 'Frame travels as electrical/optical bits to the access switch.', headers: { Layer: 'L1/L2', 'Src MAC': 'aa:11:..:01', 'Dst MAC': 'cc:dd:..:01', EtherType: '0x0800' } },
      { from: 1, to: 2, label: 'CAM Forward', pdu: 'VLAN 10 Frame', color: '#22D3EE', info: 'Switch matches Dst MAC and forwards unchanged IP/TTL toward the gateway router.', headers: { Layer: 'L2 Switch', VLAN: '10', Action: 'Unicast Hit', TTL: '64 (Unchanged)' } },
      { from: 2, to: 3, label: 'Route & Re-frame', pdu: 'TTL=63 New L2', color: '#A855F7', info: 'Router strips L2, decrements TTL (64→63), chooses next hop via LPM, writes new L2 header.', headers: { Layer: 'L3 Route', TTL: '63 (-1)', Dst: '93.184.216.34', Port: 'TCP 443' } },
      { from: 3, to: 3, label: 'Verified Unwrap', pdu: 'HTTP Payload', color: '#34D399', info: 'Server verifies FCS/checksum, strips headers, and hands clean HTTP request to the app socket.', headers: { Layer: 'L2→L7', Socket: ':443', Checksum: 'Verified', Payload: 'GET / HTTP/2' } },
    ],
  },

  'arp-exchange': {
    id: 'arp-exchange',
    title: 'ARP Broadcast Request & Unicast Reply',
    subtitle: 'Resolving an IPv4 address to an Ethernet MAC address on the local broadcast domain.',
    nodes: [
      { label: 'Host A', sub: '.10.10', x: 76, color: '#22D3EE' },
      { label: 'Switch', sub: 'VLAN 10', x: 248, color: '#A855F7' },
      { label: 'Host B', sub: '.10.20', x: 420, color: '#FBBF24' },
      { label: 'Gateway', sub: '.10.1', x: 592, color: '#34D399' },
    ],
    steps: [
      { from: 0, to: 1, label: 'ARP Broadcast', pdu: 'FF:FF:FF:FF:FF:FF', color: '#FBBF24', info: 'Host A broadcasts: Who has 192.168.10.1? Tell 192.168.10.10.', headers: { Proto: 'ARP (0x0806)', Op: '1 (Request)', DstMAC: 'FF:FF:FF:FF:FF:FF', TargetIP: '192.168.10.1' } },
      { from: 1, to: 2, label: 'Flood Port 2', pdu: 'Drop (Mismatch)', color: '#FBBF24', info: 'Switch floods VLAN 10; Host B drops because target IP does not match.', headers: { CAM: 'Learn A on Gi0/1', Action: 'Flood', HostB: 'Drop (mismatch)' } },
      { from: 1, to: 3, label: 'Flood Port 3', pdu: 'Match .10.1', color: '#22D3EE', info: 'Gateway matches .10.1 and caches Host A MAC automatically.', headers: { Match: '192.168.10.1', Cached: '.10.10→aa:..:01', Op: 'Reply queued' } },
      { from: 3, to: 0, label: 'Unicast Reply', pdu: 'Verified cc:..:01', color: '#34D399', info: 'Gateway sends unicast ARP Reply straight to Host A; cache becomes REACHABLE.', headers: { Op: '2 (Reply)', SenderMAC: 'cc:dd:ee:00:00:01', DstMAC: 'aa:11:..:01', Mode: 'Unicast' } },
    ],
  },

  'tcp-handshake': {
    id: 'tcp-handshake',
    title: 'TCP 3-Way Handshake & Flow Control',
    subtitle: 'SYN → SYN-ACK → ACK establishes ordered, reliable byte streams before app data moves.',
    nodes: [
      { label: 'Client', sub: '10.10.2.5:54321', x: 76, color: '#22D3EE' },
      { label: 'Firewall', sub: 'Conntrack', x: 248, color: '#FBBF24' },
      { label: 'LB / Proxy', sub: 'L4 ECMP', x: 420, color: '#A855F7' },
      { label: 'Server', sub: ':443 LISTEN', x: 592, color: '#34D399' },
    ],
    steps: [
      { from: 0, to: 3, label: 'SYN', pdu: 'SYN seq=1000', color: '#22D3EE', info: 'Client picks random ISN 1000, negotiates MSS=1460 and Window Scale.', headers: { Flags: 'SYN', Seq: '1000', MSS: '1460', Win: '64240', TTL: '64' } },
      { from: 3, to: 0, label: 'SYN-ACK', pdu: 'SYN-ACK ack=1001', color: '#34D399', info: 'Server acknowledges ISN+1 and advertises its own ISN 5000 + SACK support.', headers: { Flags: 'SYN,ACK', Seq: '5000', Ack: '1001', SACK: 'Yes', TTL: '56' } },
      { from: 0, to: 3, label: 'ACK Established', pdu: 'ACK ESTABLISHED', color: '#34D399', info: 'Connection is ESTABLISHED; stateful firewall promotes session.', headers: { Flags: 'ACK', Seq: '1001', Ack: '5001', State: 'ESTABLISHED', RTT: '14 ms' } },
      { from: 0, to: 3, label: 'PSH+ACK Data', pdu: 'HTTP/TLS Stream', color: '#22D3EE', info: 'Ordered data segments move within the receiver rwnd and congestion cwnd.', headers: { Flags: 'PSH,ACK', Port: 'TCP 443', Payload: 'TLS ClientHello', Window: 'Scaling ×128' } },
    ],
  },

  'nat-translation': {
    id: 'nat-translation',
    title: 'NAT / PAT Translation Table',
    subtitle: 'Mapping RFC 1918 private sockets onto a single public IPv4 address using unique ports.',
    nodes: [
      { label: 'LAN Host', sub: '192.168.1.10', x: 76, color: '#22D3EE' },
      { label: 'NAT Router', sub: '203.0.113.5', x: 248, color: '#FBBF24' },
      { label: 'ISP', sub: 'Public Transit', x: 420, color: '#A855F7' },
      { label: 'Web API', sub: '198.51.100.44', x: 592, color: '#34D399' },
    ],
    steps: [
      { from: 0, to: 1, label: 'Outbound TCP', pdu: '.1.10:51234', color: '#22D3EE', info: 'Client initiates HTTPS from non-routable private address.', headers: { InsideLocal: '192.168.1.10:51234', Dst: '198.51.100.44:443', TTL: '64' } },
      { from: 1, to: 3, label: 'PAT Rewrite', pdu: '203.0.113.5:40001', color: '#FBBF24', info: 'Router swaps Src IP:Port to public IP + mapped port :40001 and logs translation.', headers: { InsideGlobal: '203.0.113.5:40001', TTL: '63', Proto: 'TCP 443' } },
      { from: 3, to: 1, label: 'Server Reply', pdu: 'SYN-ACK :40001', color: '#34D399', info: 'API responds to the public IP and ephemeral mapped port :40001.', headers: { Src: '198.51.100.44:443', Dst: '203.0.113.5:40001', Flags: 'SYN-ACK' } },
      { from: 1, to: 0, label: 'Un-NAT Deliver', pdu: '→ .1.10:51234', color: '#34D399', info: 'Router looks up :40001 and delivers packet back to 192.168.1.10:51234.', headers: { Match: ':40001 ↔ .1.10:51234', Delivered: 'Verified', TTL: '55' } },
    ],
  },

  'dns-lookup': {
    id: 'dns-lookup',
    title: 'Recursive DNS Lookup (UDP 53 / DoH)',
    subtitle: 'Resolving opennet.org from Root (.) → TLD (.org) → Authoritative NS with TTL caching.',
    nodes: [
      { label: 'Browser', sub: 'Stub Cache', x: 76, color: '#22D3EE' },
      { label: 'Resolver', sub: 'DoH / :53', x: 248, color: '#A855F7' },
      { label: 'Root / TLD', sub: '. → .org', x: 420, color: '#FBBF24' },
      { label: 'Auth NS', sub: 'A / AAAA', x: 592, color: '#34D399' },
    ],
    steps: [
      { from: 0, to: 1, label: 'DoH Query', pdu: 'AAAA opennet.org?', color: '#22D3EE', info: 'Encrypted DoH (:443) or UDP/53 query leaves the OS stub resolver.', headers: { Transport: 'DoH TCP/UDP 443', Type: 'A + AAAA', Flags: 'RD=1', DNSSEC: 'DO=1' } },
      { from: 1, to: 2, label: 'Root → TLD', pdu: 'Referral NS', color: '#FBBF24', info: 'Root refers resolver to .org TLD servers; TLD refers to authoritative zone NS.', headers: { Status: 'NOERROR Referral', Step: 'Root → .org → Auth', Port: 'UDP 53' } },
      { from: 1, to: 3, label: 'DNSSEC Valid', pdu: '198.51.100.12', color: '#34D399', info: 'Authoritative NS returns signed A/AAAA records + TTL=300 seconds.', headers: { RCODE: 'NOERROR', A: '198.51.100.12', TTL: '300s', RRSIG: 'Valid' } },
      { from: 1, to: 0, label: 'Cached Hit', pdu: 'TTL=300s OK', color: '#34D399', info: 'Resolver returns IP to browser and caches answer for 300s to eliminate future RTTs.', headers: { Cache: 'Stored 300s', Latency: '~22ms cold / <1ms warm', Privacy: 'DoH Encrypted' } },
    ],
  },

  'quic-migration': {
    id: 'quic-migration',
    title: 'QUIC / HTTP/3 Connection Migration (Wi-Fi → 5G)',
    subtitle: 'Connection IDs decouple sessions from IP/Port 4-tuples — zero drop switching networks!',
    nodes: [
      { label: 'Phone (Wi-Fi)', sub: '192.168.1.9', x: 76, color: '#22D3EE' },
      { label: 'Phone (5G)', sub: '100.64.9.42', x: 248, color: '#FBBF24' },
      { label: 'Anycast Edge', sub: 'UDP :443', x: 420, color: '#A855F7' },
      { label: 'HTTP/3 Origin', sub: 'CID=0x8f3a', x: 592, color: '#34D399' },
    ],
    steps: [
      { from: 0, to: 2, label: 'Active Stream', pdu: 'QUIC CID=0x8f3a', color: '#22D3EE', info: 'Video stream runs over UDP/443 QUIC with independent streams (no TCP HoL blocking).', headers: { Proto: 'QUIC v1 (RFC 9000)', CID: '0x8f3a91c2', Src: 'Wi-Fi .1.9:55110', Port: 'UDP 443' } },
      { from: 1, to: 2, label: 'Path Switch', pdu: 'PATH_CHALLENGE', color: '#FBBF24', info: 'User leaves Wi-Fi! New 5G IP sends encrypted frame bearing the SAME CID=0x8f3a.', headers: { Frame: 'PATH_CHALLENGE', CID: '0x8f3a91c2 (same!)', NewSrc: '5G 100.64.9.42', Drop: '0 ms outage' } },
      { from: 2, to: 1, label: 'Path Validated', pdu: 'PATH_RESPONSE', color: '#34D399', info: 'Edge validates return path reachability (anti-amplification limit lifted).', headers: { Frame: 'PATH_RESPONSE', AntiAmp: '3x cleared', CC: 'New path probe', TLS: 'No re-handshake' } },
      { from: 1, to: 3, label: 'Stream Resumes', pdu: 'HTTP/3 Frames', color: '#22D3EE', info: 'Session continues uninterrupted on 5G without tearing down TLS or buffering video.', headers: { State: 'Migrated Seamlessly', PacketLoss: '0 streams reset', '0-RTT': 'Supported' } },
    ],
  },

  'tls-mlkem': {
    id: 'tls-mlkem',
    title: 'Hybrid TLS 1.3 + Post-Quantum ML-KEM Handshake',
    subtitle: 'Combines classical X25519 with NIST FIPS 203 ML-KEM-768 to stop Harvest-Now-Decrypt-Later.',
    nodes: [
      { label: 'Client', sub: 'X25519+ML-KEM', x: 76, color: '#22D3EE' },
      { label: 'DPI / Tap', sub: 'HNDL Threat', x: 248, color: '#FBBF24' },
      { label: 'Edge Proxy', sub: 'ML-DSA Cert', x: 420, color: '#A855F7' },
      { label: 'App Origin', sub: 'mTLS Internal', x: 592, color: '#34D399' },
    ],
    steps: [
      { from: 0, to: 2, label: 'ClientHello PQC', pdu: 'X25519MLKEM768', color: '#A855F7', info: 'Client sends hybrid key_share: 32B X25519 pubkey + 1184B ML-KEM-768 encapsulation key.', headers: { Version: 'TLS 1.3', Group: 'X25519MLKEM768', KeyShare: '1216 bytes', Note: 'Fits ~1-2 TCP pkts' } },
      { from: 1, to: 2, label: 'HNDL Passive Tap', pdu: 'Archives Ciphertext', color: '#FBBF24', info: 'Adversary archives traffic hoping future quantum computers break classical ECDH.', headers: { Threat: 'HNDL (Store Now)', ClassicalOnly: 'Vulnerable to Shor', HybridPQC: 'Quantum-resistant' } },
      { from: 2, to: 0, label: 'ML-KEM ServerHello', pdu: 'ML-KEM CT + Sig', color: '#A855F7', info: 'Server returns 1088B ML-KEM ciphertext + X25519 share + encrypted certificate/Finished (1-RTT).', headers: { Ciphertext: '1088 bytes', Auth: 'Cert + ML-DSA / ECDSA', RTT: '1-RTT', AEAD: 'AES-256-GCM' } },
      { from: 0, to: 3, label: 'PQ Session Verified', pdu: 'Hybrid HKDF OK', color: '#34D399', info: 'Shared secret derives from BOTH classical + ML-KEM outputs; even breaking one keeps data safe.', headers: { KDF: 'HKDF(X25519 || ML-KEM)', PFS: 'Enabled', Status: 'PQ-Protected' } },
    ],
  },

  'ebpf-xdp': {
    id: 'ebpf-xdp',
    title: 'Kernel Fast Path: eBPF / XDP Driver Packet Drop',
    subtitle: 'Dropping DDoS floods directly inside the NIC driver BEFORE Linux allocates sk_buff structs.',
    nodes: [
      { label: 'NIC Hardware', sub: 'RX Ring', x: 76, color: '#FBBF24' },
      { label: 'XDP Hook', sub: 'eBPF Verifier', x: 248, color: '#22D3EE' },
      { label: 'Net Stack', sub: 'sk_buff / TC', x: 420, color: '#A855F7' },
      { label: 'User App', sub: 'Socket :443', x: 592, color: '#34D399' },
    ],
    steps: [
      { from: 0, to: 1, label: 'RX DMA Flood', pdu: 'SYN Flood Frame', color: '#FBBF24', info: 'NIC DMA writes raw packet buffer straight into memory ring and invokes XDP program.', headers: { Hook: 'XDP_DRV (Driver)', Alloc: 'Zero sk_buff yet', Rate: '10M+ PPS/core' } },
      { from: 1, to: 1, label: 'XDP_DROP', pdu: 'DROP in 40 ns!', color: '#FBBF24', info: 'Verified eBPF program hits blocked CIDR in BPF_MAP_TYPE_LPM_TRIE and immediately returns XDP_DROP.', headers: { Action: 'XDP_DROP', Cost: '~30–60 ns', Stack: 'Bypassed completely', Map: 'BPF LPM Trie' } },
      { from: 1, to: 2, label: 'Clean XDP_PASS', pdu: 'XDP_PASS :443', color: '#22D3EE', info: 'Legitimate traffic returns XDP_PASS and proceeds to sk_buff / TC / netfilter.', headers: { Action: 'XDP_PASS', DstPort: '443', SrcScore: 'Trusted' } },
      { from: 2, to: 3, label: 'App Delivered', pdu: 'SLA Verified', color: '#34D399', info: 'User-space server stays responsive with low CPU even under volumetric flood.', headers: { CPU: 'Minimal drop load', App: 'Healthy SLA', Telemetry: 'BPF ringbuf metrics' } },
    ],
  },

  'p2p-gossipsub': {
    id: 'p2p-gossipsub',
    title: 'Blockchain P2P: Kademlia DHT + GossipSub Mesh',
    subtitle: 'Peer discovery via XOR distance DHT followed by eager mesh propagation + lazy IHAVE/IWANT gossip.',
    nodes: [
      { label: 'Validator A', sub: 'PeerID 12D3..a1', x: 76, color: '#22D3EE' },
      { label: 'Bootstrap DHT', sub: 'Kademlia XOR', x: 248, color: '#A855F7' },
      { label: 'Mesh Peer B', sub: 'D=6 Topic Mesh', x: 420, color: '#A855F7' },
      { label: 'Lazy Peer C', sub: 'Gossip Only', x: 592, color: '#34D399' },
    ],
    steps: [
      { from: 0, to: 1, label: 'DHT FIND_NODE', pdu: 'XOR Dist Lookup', color: '#A855F7', info: 'New node queries Kademlia DHT over libp2p to discover peers and NAT hole-punch via DCUtR.', headers: { Proto: 'libp2p /kad/1.0.0', Metric: 'XOR(ID_a, ID_b)', Traversal: 'AutoNAT + DCUtR' } },
      { from: 0, to: 2, label: 'Eager Publish', pdu: 'Block #9421', color: '#22D3EE', info: 'Validator A sends full block payload over eager GossipSub mesh (degree D≈6–8).', headers: { Proto: 'GossipSub v1.2', Topic: '/eth2/beacon_block', Mode: 'Eager Full Msg', Score: 'PeerScore +12' } },
      { from: 2, to: 3, label: 'IHAVE Metadata', pdu: 'IHAVE [msgID]', color: '#A855F7', info: 'Peer B advertises message IDs via lazy IHAVE gossip instead of duplicating full blocks.', headers: { Control: 'IHAVE', MsgID: '0x7c9e..f02', Bandwidth: 'Saved ~85%', Heartbeat: '0.7s' } },
      { from: 3, to: 2, label: 'IWANT Verified', pdu: 'IWANT [msgID]', color: '#34D399', info: 'Peer C requests missing block directly with IWANT (or sends IDONTWANT if already received).', headers: { Control: 'IWANT', Defense: 'Eclipse Bucketing', Result: 'Synced <1s' } },
    ],
  },
};
