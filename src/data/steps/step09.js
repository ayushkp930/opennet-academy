export default {
  number: 9,
  slug: 'step09',
  title: 'Wireless (Wi-Fi 6E/7 MLO) & 5G/NTN',
  preset: 'quic-migration',
  hasSubnetCalc: false,
  objectives: [
    'Calculate Signal-to-Noise Ratio (SNR) in dB and relate RF power math to QAM modulation rates.',
    'Explain Wi-Fi 6E 6 GHz channels and Wi-Fi 7 (802.11be) MLO, 320 MHz bandwidth, and 4K-QAM.',
    'Describe 5G Service-Based Architecture, network slicing, and 3GPP NTN satellite propagation latency.',
  ],
  slides: [
    {
      id: 's09-1',
      title: 'RF Physics: dBm, Noise Floor, SNR & QAM',
      summary: 'Wireless throughput hinges on logarithmic signal-to-noise ratio (SNR), which dictates how densely bits pack into each symbol.',
      points: [
        'dBm power scale: Logarithmic power relative to 1 mW; +3 dB doubles power, −3 dB halves power, and +10 dB multiplies power by 10× (20 dBm = 100 mW, 0 dBm = 1 mW).',
        'SNR calculation: SNR (dB) = Received Signal (dBm) − Noise Floor (dBm); for example, −60 dBm signal over a −95 dBm noise floor yields 35 dB SNR.',
        'Adaptive MCS & QAM: Higher SNR allows denser constellations — QPSK (2 bits/symbol), 64-QAM (6 bits), 1024-QAM (10 bits), and 4096-QAM (12 bits, typically requiring ~35+ dB SNR).',
        'Free-space path loss: Higher frequencies attenuate more rapidly over distance and through walls (6 GHz and mmWave lose more signal across concrete than 2.4 GHz or sub-1 GHz).',
        'Shared half-duplex medium: Wi-Fi clients contend via CSMA/CA collision avoidance, so a single distant client transmitting slowly consumes disproportionate airtime.',
      ],
      code: {
        label: 'Checking live wireless link SNR and MCS rate',
        language: 'bash',
        snippet: 'iw dev wlan0 link',
        output: `SSID: OpenNet-6E   freq: 6135 MHz (channel 37, 160 MHz)
signal: -58 dBm    noise: -94 dBm    SNR: 36 dB
tx bitrate: 2401.9 MBit/s  HE-MCS 11  HE-NSS 2  HE-GI 0.8us`,
      },
    },
    {
      id: 's09-2',
      title: 'Wi-Fi 6E: 6 GHz Spectrum, OFDMA & Clean Airtime',
      summary: 'Wi-Fi 6E extends Wi-Fi 6 (802.11ax) into the clean 6 GHz band, free of legacy clients and congested 2.4/5 GHz channels.',
      points: [
        'Spectrum expansion: Adds up to 1200 MHz in the US (5.925–7.125 GHz; 500 MHz in several other regions), delivering up to seven non-overlapping 160 MHz channels.',
        'No legacy drag: Only Wi-Fi 6E/7 clients can operate in 6 GHz, eliminating 802.11a/b/g slow protection frames and shrinking beacon airtime overhead.',
        'Mandatory security: WPA3 (SAE authentication and Protected Management Frames) is strictly required on 6 GHz — WEP, WPA2-PSK, and open unencrypted networks are disallowed (OWE replaces open).',
        'OFDMA & Resource Units: Splits a single channel into narrow sub-carrier groups (RUs) so the AP serves multiple small-packet clients simultaneously instead of waiting turn by turn.',
        'Discovery & efficiency: Preferred Scanning Channels (PSC, every 80 MHz) speed 6 GHz discovery; BSS Coloring reduces co-channel contention; Target Wake Time (TWT) cuts IoT battery draw.',
      ],
      callout: {
        tone: 'info',
        title: 'Why 6 GHz Needs Higher AP Density',
        text: 'Because 6 GHz wavelengths experience higher wall attenuation and lower power caps for Low Power Indoor (LPI) APs, reusing an old 2.4 GHz AP grid often leaves coverage holes — plan fresh RF surveys.',
      },
    },
    {
      id: 's09-3',
      title: 'Wi-Fi 7 (802.11be): MLO, 320 MHz & 4K-QAM',
      summary: 'Wi-Fi 7 boosts peak throughput and slashes tail latency using Multi-Link Operation, doubled channel width, and 4096-QAM.',
      points: [
        'Multi-Link Operation (MLO): A single Wi-Fi 7 device attaches across 2.4, 5, and 6 GHz simultaneously to aggregate bandwidth, steer around interference, or duplicate latency-critical frames.',
        'STR vs NSTR modes: Simultaneous Transmit and Receive (STR) lets a client TX on 5 GHz while RXing on 6 GHz; Non-STR requires aligned TX/RX slots when radios sit too close in frequency.',
        '320 MHz channels: Doubles Wi-Fi 6E maximum channel width inside 6 GHz (up to three non-overlapping 320 MHz channels in 1200 MHz US spectrum).',
        '4096-QAM (4K-QAM): Packs 12 bits per symbol instead of 10 bits in 1024-QAM — a 20% raw PHY rate increase achievable at short range with very high SNR.',
        'Preamble Puncturing & Multi-RU: Notches out only the interfered 20 MHz slice inside a wide 160/320 MHz channel instead of collapsing the whole channel, while assigning multiple RUs per user.',
      ],
      callout: {
        tone: 'tip',
        title: 'MLO Cuts Tail Latency More Than Average Speed',
        text: 'For AR/VR, cloud gaming, and voice, switching packets instantaneously to whichever radio link is idle removes multi-millisecond contention spikes far better than chasing wider channels alone.',
      },
    },
    {
      id: 's09-4',
      title: '5G Architecture: RAN, SBA Core & Network Slicing',
      summary: '5G decouples user-plane forwarding from a cloud-native HTTP/2 Service-Based Architecture and enables isolated end-to-end slices.',
      points: [
        'Disaggregated RAN & spectrum: gNodeB splits into RU, DU, and CU functions; FR1 (sub-6 GHz / up to 7.125 GHz) balances range and capacity, while FR2 (mmWave, 24.25–52.6 GHz+) delivers ultra-high short-range capacity.',
        'Standalone (SA) vs Non-Standalone (NSA): NSA anchors control signaling on legacy 4G LTE EPC; SA uses a pure 5G Core (5GC) required for ultra-low latency and full network slicing.',
        'Service-Based Architecture (SBA): Control-plane network functions communicate via RESTful HTTP/2 JSON APIs — AMF (access/mobility), SMF (session), UDM/AUSF (subscriber auth), PCF (policy), and NRF (discovery).',
        'User Plane Function (UPF): Handles high-speed packet forwarding, encapsulation (GTP-U), QoS enforcement, and edge local breakout — separating CUPS (Control and User Plane Separation).',
        'Network slicing (S-NSSAI): Runs logically isolated virtual networks on shared physical radio/core infrastructure targeting eMBB (broadband), URLLC (low latency), and mMTC/MIoT (massive sensors).',
      ],
      code: {
        label: '5G Standalone control-plane vs user-plane split',
        language: 'text',
        snippet: 'Core NF roles',
        output: `UE  <--N1-->  AMF  <--HTTP/2 SBI-->  SMF / AUSF / UDM / PCF (discovered via NRF)
UE  <--Uu-->  gNodeB  <--N3 (GTP-U)-->  UPF  <--N6-->  Data Network / Internet
                      <--N4 (PFCP)--->  SMF programs forwarding rules into UPF`,
      },
    },
    {
      id: 's09-5',
      title: '3GPP NTN: LEO, MEO & GEO Satellite Networking',
      summary: '3GPP Releases 17–19 integrate satellites into 5G Non-Terrestrial Networks, bounded strictly by speed-of-light distance.',
      preset: 'quic-migration',
      points: [
        'Orbital altitude & RTT physics: GEO (~35,786 km) incurs ~480–560 ms user round-trip latency; MEO (~8,000–20,000 km) yields ~110–150 ms; LEO (~550–1,200 km) drops RTT to ~25–50 ms.',
        'Transparent vs regenerative payloads: Transparent (bent-pipe) satellites relay RF straight to ground gateways running gNodeB; regenerative satellites host gNodeB processing onboard with optical inter-satellite links.',
        'NTN radio adaptations: Long propagation delays demand enlarged Timing Advance, disabled or expanded HARQ feedback loops, and GNSS-assisted pre-compensation for fast LEO Doppler shifts.',
        'Handovers across beams: A LEO satellite orbits at ~7.5 km/s, switching overhead every few minutes, so NTN schedules time/location-triggered conditional handovers.',
        'Direct-to-Cell & backup: Modern 3GPP NR-NTN lets unmodified or dual-mode handsets fall back seamlessly from terrestrial 5G to satellite messaging, voice, and emergency SOS.',
      ],
      callout: {
        tone: 'warning',
        title: 'Latency Dominates TCP Throughput on GEO Links',
        text: 'Even a 100 Mbps GEO satellite link performs poorly under small default TCP windows because Bandwidth-Delay Product (BDP) reaches 100 Mbps × 0.55 s ≈ 6.9 MB! Window scaling, BBR, or QUIC tuning are vital.',
      },
    },
  ],
  quiz: [
    {
      id: 'q09-1',
      question: 'A Wi-Fi 7 receiver measures a signal strength of −57 dBm and a noise floor of −93 dBm. What is the SNR?',
      options: ['−150 dB', '36 dB', '36 dBm', '18 dB'],
      correctIndex: 1,
      explanation: 'SNR is a relative ratio expressed in dB (not dBm): −57 dBm minus (−93 dBm) equals 36 dB, high enough to support 1024-QAM or 4096-QAM.',
    },
    {
      id: 'q09-2',
      question: 'How many bits per symbol does Wi-Fi 7 4096-QAM encode, and what raw PHY gain does it provide over Wi-Fi 6 1024-QAM?',
      options: [
        '12 bits per symbol, a 20% gain over 10-bit 1024-QAM',
        '16 bits per symbol, a 60% gain over 10-bit 1024-QAM',
        '10 bits per symbol, a 25% gain over 8-bit 256-QAM',
        '12 bits per symbol, a 50% gain over 8-bit 256-QAM',
      ],
      correctIndex: 0,
      explanation: 'Because 2^12 = 4096 and 2^10 = 1024, 4K-QAM packs 12 bits per symbol versus 10 bits — a 20% raw symbol rate increase (requiring very high SNR).',
    },
    {
      id: 'q09-3',
      question: 'Which Wi-Fi 7 (802.11be) feature allows an AP to keep using a 320 MHz channel while skipping a single 20 MHz slice experiencing incumbent interference?',
      options: [
        'BSS Coloring',
        'Target Wake Time (TWT)',
        'Preferred Scanning Channels (PSC)',
        'Preamble Puncturing',
      ],
      correctIndex: 3,
      explanation: 'Preamble Puncturing notches out only the interfered 20 MHz sub-channel so the remaining spectrum inside a wide 160 MHz or 320 MHz channel remains usable.',
    },
    {
      id: 'q09-4',
      question: 'In a 5G Standalone (SA) core, which network function is responsible for forwarding user-plane IP packets (GTP-U encapsulation) between the gNodeB and the data network?',
      options: ['AMF', 'NRF', 'UPF', 'AUSF'],
      correctIndex: 2,
      explanation: 'The User Plane Function (UPF) handles actual packet forwarding on the N3/N6 interfaces under control rules pushed by SMF via N4 (PFCP). AMF, NRF, and AUSF are control-plane functions.',
    },
    {
      id: 'q09-5',
      question: 'Which security protocol is mandatory for protected SSIDs operating in the Wi-Fi 6E / 7 6 GHz band?',
      options: ['WPA2-PSK (AES-CCMP)', 'WEP-128', 'WPA3 (SAE with PMF)', 'Open unencrypted without OWE'],
      correctIndex: 2,
      explanation: 'The 6 GHz band strictly mandates WPA3 (SAE for secured networks or OWE for enhanced open networks) along with Protected Management Frames (PMF).',
    },
    {
      id: 'q09-6',
      question: 'Approximately what end-to-end round-trip latency is imposed by speed-of-light physics for a Low Earth Orbit (LEO, ~550 km) versus a Geostationary (GEO, ~35,786 km) satellite link?',
      options: [
        'LEO ~5 ms; GEO ~60 ms',
        'LEO ~25–50 ms; GEO ~480–560 ms',
        'LEO ~120 ms; GEO ~240 ms',
        'LEO ~250 ms; GEO ~1200 ms',
      ],
      correctIndex: 1,
      explanation: 'GEO sits ~35,786 km overhead (~120 ms one-way per hop, yielding ~480–560 ms user round-trip), whereas LEO at ~550 km keeps end-to-end RTT around 25–50 ms.',
    },
  ],
  challenge: {
    id: 'ch09',
    title: 'Hybrid Wi-Fi 7 & 5G/NTN Site Telemetry Check',
    scenario: 'A remote field site connects locally over Wi-Fi 7 while backhauling through a 5G Standalone + NTN gateway. Extract the exact SNR, Wi-Fi 7 feature, 5G forwarding NF, and satellite orbit class from the report.',
    artifactLabel: 'Wireless & NTN Telemetry Report',
    artifact: `[WLAN] Band: 5 GHz + 6 GHz simultaneous STR link aggregation
[WLAN] Channel: 320 MHz (6 GHz) | RSSI: -61 dBm | Noise Floor: -96 dBm
[WLAN] Modulation: 4096-QAM (12 bits/symbol)
[5GC]  Slice S-NSSAI: SST=2 (URLLC) | N3 GTP-U Tunnel -> Edge Node 10.44.0.9 (N6 breakout)
[NTN]  Backhaul Altitude: 550 km | Measured RTT: 34 ms | Regenerative gNodeB onboard`,
    hint: 'Compute SNR = signal - noise floor (in dB), name the 3-letter Wi-Fi 7 multi-band feature, identify the 3-letter 5G user-plane forwarding NF, and name the 3-letter satellite orbit.',
    fields: [
      { id: 'f1', label: 'Computed SNR (in dB)', placeholder: 'e.g. 35', regex: '^35\\s*(dB|db)?$' },
      { id: 'f2', label: 'Wi-Fi 7 simultaneous multi-band feature (acronym)', placeholder: 'e.g. MLO', match: ['mlo', 'multi-link operation', 'multi link operation'] },
      { id: 'f3', label: '5G Core user-plane NF terminating N3/N6', placeholder: 'e.g. UPF', match: ['upf', 'user plane function'] },
      { id: 'f4', label: 'Satellite orbit class at 550 km (acronym)', placeholder: 'e.g. LEO / MEO / GEO', match: ['leo', 'low earth orbit'] },
    ],
  },
};
