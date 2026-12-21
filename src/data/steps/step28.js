export default {
  number: 28,
  slug: 'step28',
  title: 'Specialized Fabrics: Storage, Multicast, VoIP & Fiber',
  preset: 'quic-migration',
  hasSubnetCalc: false,
  objectives: [
    'Isolate and tune iSCSI, NFS, and SMB storage traffic with end-to-end jumbo MTU 9000 validation.',
    'Design Layer 2/3 IP multicast delivery using 224.0.0.0/4 addressing, IGMPv2/v3 snooping, and PIM-SM.',
    'Engineer VoIP QoS (RTP/SRTP, jitter, MOS, DSCP EF 46), PoE 802.3af/at/bt budgets, and SMF/MMF fiber optics.',
  ],
  slides: [
    {
      id: 's28-1',
      title: 'IP Storage Fabrics: iSCSI, NFS, SMB & Jumbo MTU',
      summary: 'Block and file storage over Ethernet trades dedicated FC hardware for predictable latency, strict VLAN isolation, and end-to-end jumbo frames.',
      points: [
        'iSCSI (TCP 3260): Encapsulates raw SCSI block commands inside TCP/IP for SAN volumes; deploy CHAP authentication and MPIO multipath failover across dual isolated subnets.',
        'NFS (TCP/UDP 2049): Delivers POSIX file shares; NFSv4.x consolidates mounting and locking onto TCP 2049 (removing legacy portmapper sprawl) and supports Kerberos auth.',
        'SMB (TCP 445): Serves Windows and cross-platform file shares; SMBv3 adds AES encryption, packet signing, multichannel aggregation, and optional SMB Direct over RDMA.',
        'Jumbo frames (MTU 9000): Raise payload-to-header efficiency and cut NIC interrupt rates, but every NIC, switch port, and L3 interface along the path must match MTU 9000 (switch hardware often reserves 9216 B).',
      ],
      callout: {
        tone: 'warning',
        title: 'Test Jumbo MTU With Do-Not-Fragment',
        text: 'A single misconfigured 1500-byte trunk causes silent drops on large storage writes while tiny health checks still pass. Verify IPv4 MTU 9000 using ping -M do -s 8972 (8972 payload + 20 B IP + 8 B ICMP).',
      },
    },
    {
      id: 's28-2',
      title: 'IP Multicast: 224.0.0.0/4, IGMP Snooping & PIM-SM',
      summary: 'One-to-many streams replicate packets inside the network fabric instead of duplicating unicast traffic at the sender.',
      points: [
        'Multicast space: IPv4 Class D reserves 224.0.0.0/4 (link-local control in 224.0.0.0/24, SSM in 232.0.0.0/8, private admin-scoped in 239.0.0.0/8); IPv6 uses ff00::/8.',
        'L2 MAC mapping: The low 23 bits of an IPv4 multicast IP map onto Ethernet MAC 01:00:5E:00:00:00 through 01:00:5E:7F:FF:FF, so 32 distinct group IPs alias onto each MAC.',
        'IGMPv2/v3 snooping: Switches listen to IGMP joins and leaves to forward groups solely to interested ports rather than flooding the VLAN; deploy an IGMP querier when no L3 multicast router sits on the VLAN.',
        'PIM-SM & RP: Protocol Independent Multicast Sparse Mode builds a shared tree (*, G) anchored at a Rendezvous Point (RP), then optionally switches to a shortest-path tree (S, G); IGMPv3 adds source-specific filtering.',
      ],
      code: {
        label: 'IPv4 multicast ranges and L2 snooping checklist',
        language: 'text',
        snippet: `224.0.0.1     All hosts (link-local, TTL=1, never routed)
224.0.0.22    IGMPv3 Membership Reports
232.0.0.0/8   Source-Specific Multicast (SSM, requires IGMPv3)
239.0.0.0/8   Administratively Scoped (private campus/IPTV/market data)
Check: igmp-snooping ENABLED + querier ACTIVE + RP reachable`,
      },
    },
    {
      id: 's28-3',
      title: 'VoIP & Real-Time Media: RTP/SRTP, Jitter & DSCP EF',
      summary: 'Interactive audio tolerates zero retransmissions, so voice networks rely on UDP framing, strict priority queueing, and bounded jitter.',
      points: [
        'Signaling vs media: SIP (5060 TCP/UDP, SIPS TLS 5061) sets up sessions via SDP; audio rides RTP over ephemeral UDP ports (RTCP on port+1 reports quality). SRTP encrypts and authenticates media using DTLS-SRTP or SDES keys.',
        'Quality targets: Keep one-way latency <= 150 ms (ITU-T G.114), jitter < 30 ms (smoothed by jitter buffers at the cost of extra delay), and packet loss < 1% to preserve intelligible codecs like G.711 or Opus.',
        'MOS scoring: Mean Opinion Score runs from 1.0 (poor) to 5.0 (excellent); toll-quality enterprise voice targets ~4.0-4.4 MOS, estimated by the ITU-T E-model R-factor.',
        'QoS DSCP EF (46): Mark voice packets Expedited Forwarding (binary 101110, value 46) for Low Latency Queueing (LLQ) with policed bandwidth caps so bulk flows cannot starve audio or control traffic.',
      ],
      callout: {
        tone: 'info',
        title: 'Enforce a QoS Trust Boundary',
        text: 'Access switches should trust DSCP EF 46 markings only from authenticated IP phones or media gateways and remark untrusted workstation traffic to CS0 (0) so bulk transfers cannot hijack the priority queue.',
      },
    },
    {
      id: 's28-4',
      title: 'Power over Ethernet: 802.3af, 802.3at & 802.3bt',
      summary: 'PoE delivers DC power alongside Ethernet data over twisted-pair copper up to 100 meters, eliminating local power outlets at edge jacks.',
      points: [
        'IEEE 802.3af (PoE / Type 1): Supplies up to 15.4 W at the switch PSE (~12.95 W guaranteed at the PD) over 2 pairs; suits basic VoIP desk phones and IoT sensors.',
        'IEEE 802.3at (PoE+ / Type 2): Delivers up to 30 W at PSE (~25.5 W at PD) over 2 pairs; powers dual-band Wi-Fi 6 APs, video phones, and standard IP cameras.',
        'IEEE 802.3bt (4PPoE / Types 3 & 4): Uses all 4 twisted pairs to deliver up to 60 W PSE (~51 W PD) in Type 3 and 90 W PSE (~71.3 W PD) in Type 4 for Wi-Fi 6E/7 APs, thin clients, and heated PTZ cameras.',
        'Budgets & cabling: LLDP-MED negotiates fine-grained 0.1 W allocations; size chassis PSU capacity against simultaneous peak draw and favor Cat6A in dense bundles to reduce resistive heat rise.',
      ],
      code: {
        label: 'IEEE PoE power delivery comparison (100 m max run)',
        language: 'text',
        snippet: `Standard           Type    Pairs   Max PSE   Guaranteed PD
802.3af (PoE)      Type 1    2      15.4 W      12.95 W
802.3at (PoE+)     Type 2    2      30.0 W      25.50 W
802.3bt (4PPoE)    Type 3    4      60.0 W      51.00 W
802.3bt (4PPoE)    Type 4    4      90.0 W      71.30 W`,
      },
    },
    {
      id: 's28-5',
      title: 'Optical Fiber: SMF OS2 vs MMF OM3/OM4 & Transceivers',
      summary: 'Choosing the right fiber core, wavelength, and pluggable optic prevents dispersion failures, dB loss, and mismatched link hardware.',
      points: [
        'Single-Mode Fiber (SMF OS2): ~9 um core (yellow jacket) driven by lasers at 1310 nm (LR, ~10 km) and 1550 nm (ER/ZR, 40-80+ km) with negligible modal dispersion for long-haul and leaf-spine backbones.',
        'Multi-Mode Fiber (MMF OM3/OM4): 50 um core (aqua/violet jacket) using 850 nm VCSEL optics (SR); modal dispersion limits reach (10GBASE-SR: ~300 m OM3, ~400 m OM4; shorter at 25G/100G).',
        'Transceiver form factors: SFP+ (10G, 1 lane), SFP28 (25G, 1 lane), QSFP+ (40G, 4x10G), QSFP28 (100G, 4x25G), and QSFP-DD/OSFP (400G/800G); check DOM/DDM RX power (dBm) against sensitivity specs.',
        'Connectors & hygiene: Duplex LC serves serial SR/LR optics while multi-fiber MPO/MTP handles parallel optics (SR4/DR4); clean ferrules before mating and never look directly into active 1310/1550 nm lasers.',
      ],
      callout: {
        tone: 'tip',
        title: 'Match Optics, Wavelength & Fiber Mode',
        text: 'Never patch an 850 nm MMF SR transceiver straight to a 1310 nm SMF LR transceiver — check wavelength, fiber core diameter, and polarity (A/B crossover vs MPO Type-A/B) before blaming switch configs.',
      },
    },
  ],
  quiz: [
    {
      id: 'q28-1',
      question: 'Which TCP/port pairing correctly matches iSCSI, NFSv4, and SMB file/block storage protocols?',
      options: [
        'iSCSI 2049, NFS 445, SMB 3260',
        'iSCSI 3260, NFS 2049, SMB 445',
        'iSCSI 445, NFS 3260, SMB 2049',
        'iSCSI 161, NFS 5060, SMB 4739',
      ],
      correctIndex: 1,
      explanation: 'iSCSI uses TCP 3260 for block storage over IP, NFS uses port 2049 (TCP for v4), and SMB uses TCP 445.',
    },
    {
      id: 'q28-2',
      question: 'Why does an L2 access switch still flood multicast traffic across an entire VLAN even when IGMP snooping is enabled?',
      options: [
        'Because IPv4 multicast uses TCP port 443 instead of IP',
        'Because jumbo frames automatically disable CAM learning',
        'Because no IGMP querier or multicast router is sending periodic Membership Queries on that VLAN',
        'Because DSCP EF 46 forces switches to broadcast frames',
      ],
      correctIndex: 2,
      explanation: 'Without an active IGMP querier or mrouter port refreshing group memberships, snooping tables cannot track active receivers reliably.',
    },
    {
      id: 'q28-3',
      question: 'What key capability does IGMPv3 introduce beyond IGMPv2 for multicast receivers?',
      options: [
        'Source-Specific Multicast (SSM) filtering so hosts join only approved (S, G) sources',
        'Automatic conversion of multicast into encrypted SRTP streams',
        'Elimination of the 224.0.0.0/4 Class D address block',
        'Inline 90 W DC power negotiation on copper ports',
      ],
      correctIndex: 0,
      explanation: 'IGMPv3 adds INCLUDE/EXCLUDE source lists, enabling SSM (232.0.0.0/8) where receivers subscribe to specific sender IPs for a group.',
    },
    {
      id: 'q28-4',
      question: 'Which DSCP marking reserves strict-priority Low Latency Queueing for real-time VoIP RTP/SRTP audio?',
      options: [
        'CS0 (0)',
        'AF11 (10)',
        'AF31 (26)',
        'EF (46)',
      ],
      correctIndex: 3,
      explanation: 'Expedited Forwarding (DSCP EF, decimal 46) marks delay-sensitive interactive media; signaling like SIP commonly uses CS3 (24) or AF31 (26).',
    },
    {
      id: 'q28-5',
      question: 'A Wi-Fi 7 tri-band AP requires 65 W at the switch port across all four twisted pairs. Which PoE standard meets that requirement?',
      options: [
        'IEEE 802.3af (Type 1)',
        'IEEE 802.3at (Type 2)',
        'IEEE 802.3bt (Type 4)',
        'IEEE 802.1Q (VLAN tagging)',
      ],
      correctIndex: 2,
      explanation: 'IEEE 802.3bt Type 4 uses all 4 pairs to supply up to 90 W at the PSE (~71.3 W guaranteed at the PD), covering a 65 W requirement.',
    },
    {
      id: 'q28-6',
      question: 'Which fiber and transceiver pairing is appropriate for a 10 km campus backbone link at 10 Gbps?',
      options: [
        'SMF OS2 (9 um) with 1310 nm SFP+ LR optics',
        'MMF OM3 (50 um) with 850 nm SFP+ SR optics',
        'Cat5e copper with PoE 802.3af injectors',
        'MMF OM4 (50 um) with passive twinax DAC cables',
      ],
      correctIndex: 0,
      explanation: 'Single-mode OS2 fiber at 1310 nm (10GBASE-LR) supports ~10 km links, whereas 850 nm MMF SR is capped around 300-400 m.',
    },
  ],
  challenge: {
    id: 'ch28',
    title: 'Specialized Fabric Commissioning Audit',
    scenario: 'A converged floor switch serves an iSCSI SAN VLAN, enterprise IP phones, and high-power Wi-Fi 7 APs. Extract the four required parameters from the pre-cutover design sheet.',
    artifactLabel: 'fabric-cutover.spec',
    artifact: `[Storage VLAN 200]
  protocol: iSCSI block target -> verify firewall allow TCP port <PORT>
  target_mtu: 9000 B IPv4 -> ping -M do -s <ICMP_PAYLOAD> (20 B IP + 8 B ICMP)

[Voice VLAN 300]
  media: SRTP G.711 (target MOS >= 4.1, jitter < 30 ms)
  qos_queue: LLQ strict priority -> DSCP EF numeric value <DSCP>

[Access Power]
  ap_draw: 62 W peak over 4 twisted pairs (90 W PSE / 71.3 W PD class)
  required_ieee_std: <POE_STD>`,
    hint: 'iSCSI listens on TCP 3260; IPv4 jumbo ping payload is 9000 - 20 - 8; VoIP EF is 46; 90 W 4-pair PoE is IEEE 802.3bt.',
    fields: [
      {
        id: 'f1',
        label: 'TCP destination port used by iSCSI storage targets',
        placeholder: 'e.g. 3260',
        match: ['3260', 'tcp 3260', 'tcp/3260'],
      },
      {
        id: 'f2',
        label: 'IPv4 ICMP payload bytes for ping -M do -s to test MTU 9000',
        placeholder: 'e.g. 8972',
        match: ['8972', '8972 bytes', '8972b'],
      },
      {
        id: 'f3',
        label: 'DSCP numeric value for VoIP Expedited Forwarding (EF)',
        placeholder: 'e.g. 46',
        match: ['46', 'ef 46', 'dscp 46'],
      },
      {
        id: 'f4',
        label: 'IEEE PoE standard supplying up to 90 W PSE over 4 pairs',
        placeholder: 'e.g. 802.3bt',
        match: ['802.3bt', 'ieee 802.3bt', '802.3bt type 4'],
      },
    ],
  },
};
