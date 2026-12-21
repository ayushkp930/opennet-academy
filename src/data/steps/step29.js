export default {
  number: 29,
  slug: 'step29',
  title: 'Telemetry: SNMP, NetFlow/IPFIX & eBPF Flow Logs',
  preset: 'ebpf-xdp',
  hasSubnetCalc: false,
  objectives: [
    'Contrast SNMPv3 USM authPriv security against legacy cleartext v1/v2c polling and traps (UDP 161/162).',
    'Explain NetFlow v9 / IPFIX (2055/4739) template records and 1:N packet-sampling accuracy tradeoffs.',
    'Compare sFlow, streaming gNMI telemetry, and zero-overhead eBPF/Cilium Hubble ringbuf flow logs.',
  ],
  slides: [
    {
      id: 's29-1',
      title: 'SNMP Architecture: v1/v2c Risks vs v3 USM authPriv',
      summary: 'Simple Network Management Protocol monitors device state via MIB OIDs, using manager polling on UDP 161 and agent alerts on UDP 162.',
      points: [
        'Polling vs notifications: Managers send GET/GETNEXT/GETBULK queries to UDP 161; agents push asynchronous Traps (unacknowledged) or Informs (acknowledged) to collector UDP 162.',
        'Legacy v1/v2c exposure: Community strings traverse the wire in cleartext with no integrity check, exposing routing state, interface counters, and device inventories to passive capture.',
        'SNMPv3 USM levels: noAuthNoPriv omits protection, authNoPriv verifies HMAC-SHA integrity without hiding data, and authPriv combines authentication with AES encryption.',
        'Operational limits: Polling every 1-5 minutes misses brief microbursts and spikes device CPU when walking giant routing or interface tables — restrict access via management VRFs and read-only views.',
      ],
      callout: {
        tone: 'warning',
        title: 'Retire Cleartext Community Strings',
        text: 'Even read-only SNMPv2c strings expose ARP tables, software versions, and BGP peers. Always standardize on SNMPv3 USM authPriv (HMAC-SHA + AES) and disable unused SNMP SET write access.',
      },
    },
    {
      id: 's29-2',
      title: 'NetFlow v9 & IPFIX: Flow Records, Templates & Ports',
      summary: 'Instead of copying entire payloads, routers aggregate packet headers into flow summaries describing who talked to whom, how much, and when.',
      points: [
        'Ports & transport: NetFlow v5/v9 commonly exports on UDP 2055; IPFIX (RFC 7011, standardized from NetFlow v9) defaults to port 4739 and supports UDP, TCP, or SCTP.',
        'Flexible templates: Unlike fixed-schema NetFlow v5, v9 and IPFIX transmit Template Records defining Information Elements (IEs) so subsequent Data Records stay compact while carrying IPv6, MPLS, VXLAN, or ASNs.',
        'Timeouts & direction: Active timeouts split long transfers (e.g., every 60 s) so collectors see ongoing traffic; inactive timeouts close idle flows after a brief quiet window.',
        'Template loss hazard: If a collector misses UDP template packets or restarts, incoming Data Records remain undecodable until the exporter refreshes templates — favor TCP/SCTP or short refresh timers.',
      ],
      code: {
        label: 'Conceptual IPFIX Template + Data Record fields',
        language: 'text',
        snippet: `Template ID: 256  (refresh every 60 s)
  IE 8  sourceIPv4Address       IE 12 destinationIPv4Address
  IE 4  protocolIdentifier      IE 1  octetDeltaCount
  IE 2  packetDeltaCount        IE 10 ingressInterface
Data Record: 10.20.1.5 -> 198.51.100.8 | proto=6 | 84,210 B | 72 pkts | if=4`,
      },
    },
    {
      id: 's29-3',
      title: '1:N Sampling Tradeoffs: Macro Visibility vs Forensics',
      summary: 'At 100 Gbps+ line rates, exporting every packet flow crushes router CPU and collector disk, forcing operators to balance sampling ratio against blind spots.',
      points: [
        'Scaling math: A 1:N ratio (such as 1:1000) exports roughly one packet sample per N observed packets; collectors multiply sampled bytes and packets by N to estimate link totals.',
        'Where sampling shines: Macro capacity planning, peering traffic matrices, top-talker dashboards, and volumetric DDoS surge detection stay accurate with minimal switch overhead.',
        'What sampling drops: Short-lived mice flows, single TCP resets/retransmits, low-volume stealth probes, and exact connection timings disappear or carry high statistical variance.',
        'Random vs deterministic: Pseudo-random 1-in-N sampling avoids periodic aliasing that fixed every-Nth-packet sampling suffers on synchronized bursts.',
      ],
      callout: {
        tone: 'info',
        title: 'Never Rely on 1:1000 Flows for Security Forensics',
        text: 'A single-packet scan or small credential replay has under a 0.1% chance of hitting a 1:1000 sampler. Pair sampled fabric flows with unsampled host/eBPF logs or targeted packet captures for incident investigations.',
      },
    },
    {
      id: 's29-4',
      title: 'sFlow vs Streaming Telemetry (gNMI / OpenConfig)',
      summary: 'Modern fabrics combine stateless header sampling for traffic analytics with push-based streaming gNMI subscriptions for crisp device health.',
      points: [
        'sFlow (UDP 6343): Stateless sampling ships the first ~128-256 bytes of raw sampled packets plus periodic interface counters directly to a collector — zero switch flow-cache RAM required.',
        'sFlow vs NetFlow/IPFIX: Stateful NetFlow/IPFIX summarizes flows inside the router; sFlow pushes truncation parsing to collectors, exposing inner VXLAN/MPLS headers at multi-terabit ASIC scale.',
        'gNMI streaming telemetry: Runs over gRPC / HTTP/2 / TLS (common ports 9339, 57400, or 6030), encoding vendor-neutral OpenConfig YANG models into compact Protobuf messages.',
        'Push modes: ON_CHANGE reports interface flaps, BGP state transitions, or DOM alerts immediately; SAMPLE streams sub-second counters smoothly without SNMP polling storms.',
      ],
      code: {
        label: 'Example gNMI OpenConfig subscription profile',
        language: 'text',
        snippet: `target: spine-01.dc1:9339 (TLS/gRPC, encoding: PROTO)
subscription-1: mode=ON_CHANGE  path=/interfaces/interface/state/oper-status
subscription-2: mode=SAMPLE     interval=5s
  path=/interfaces/interface/state/counters`,
      },
    },
    {
      id: 's29-5',
      title: 'eBPF Observability: Socket, TC, XDP & Hubble/Cilium',
      summary: 'Verified eBPF programs inspect traffic directly inside the Linux kernel, yielding unsampled east-west workload telemetry with minimal CPU cost.',
      points: [
        'Hook layers: Socket/sock_ops hooks expose L4/L7 metadata tied to cgroups/UIDs; TC (Traffic Control) parses sk_buff ingress/egress flows; XDP captures pre-allocation RX drops at NIC driver speed.',
        'BPF ring buffer: BPF_MAP_TYPE_RINGBUF provides a shared, cross-CPU, variable-size ordered event queue that replaces legacy per-CPU perf buffers with lower memory footprint and wakeup overhead.',
        'Cilium & Hubble: Enrich raw IP:port tuples with Kubernetes pod/namespace/service identities, DNS queries, HTTP/gRPC status codes, and exact FORWARDED or DROPPED policy verdicts.',
        'Closing the east-west gap: Pod-to-pod hairpin traffic on the same node never traverses physical top-of-rack switches, making host eBPF telemetry indispensable alongside gNMI and sFlow.',
      ],
      callout: {
        tone: 'tip',
        title: 'Triangulate With Three Complementary Layers',
        text: 'Use gNMI for box health and link state, sFlow or IPFIX for spine-leaf capacity matrices, and eBPF/Hubble inside compute hosts for unsampled workload and policy visibility.',
      },
    },
  ],
  quiz: [
    {
      id: 'q29-1',
      question: 'Which SNMP configuration protects both credential integrity and payload confidentiality across management links?',
      options: [
        'SNMPv1 with a complex read-only community string',
        'SNMPv2c restricted to UDP port 162',
        'SNMPv3 USM configured with authPriv (HMAC-SHA + AES)',
        'SNMPv3 USM configured with noAuthNoPriv',
      ],
      correctIndex: 2,
      explanation: 'SNMPv3 USM authPriv authenticates requests with HMAC (preventing tampering/spoofing) and encrypts payloads with AES; v1/v2c and noAuthNoPriv expose cleartext data.',
    },
    {
      id: 'q29-2',
      question: 'What happens if an IPFIX collector (port 4739) restarts over UDP and misses exporter Template Records?',
      options: [
        'Incoming Data Records cannot be decoded until templates are refreshed',
        'The collector automatically falls back to NetFlow v1 polling on UDP 161',
        'The exporter drops all customer production packets immediately',
        'The switch disables TLS across gNMI subscriptions',
      ],
      correctIndex: 0,
      explanation: 'IPFIX and NetFlow v9 rely on Template Records to describe Data Record schemas; using TCP/SCTP or shorter refresh intervals minimizes blind windows after collector restarts.',
    },
    {
      id: 'q29-3',
      question: 'A border router exports 1:1000 sampled flows showing 4.2 MB on a flow. What is the estimated real byte total, and what risk remains?',
      options: [
        '4.2 KB; SNMP traps may duplicate',
        '4.2 GB; short-lived mice flows and single-packet anomalies may be missed completely',
        '4.2 MB; jumbo frames corrupt sampling headers',
        '42 MB; BGP paths lose AS_PATH prepending',
      ],
      correctIndex: 1,
      explanation: 'Multiply sampled volume by N (4.2 MB x 1000 = 4.2 GB) for macro estimation, while keeping in mind sampling misses rare low-packet flows and exact flag sequences.',
    },
    {
      id: 'q29-4',
      question: 'How does sFlow (UDP 6343) differ architecturally from stateful NetFlow/IPFIX export on high-speed switches?',
      options: [
        'sFlow requires deep L7 TLS decryption inside switch TCAM',
        'sFlow only sends traps when CPU exceeds 90%',
        'sFlow uses stateless truncated packet-header and counter sampling, requiring no flow cache on the switch',
        'sFlow runs exclusively over HTTP/2 Protobuf streams',
      ],
      correctIndex: 2,
      explanation: 'sFlow forwards raw truncated frame headers and interface counters immediately without maintaining a stateful flow table, scaling cheaply to multi-terabit ASICs.',
    },
    {
      id: 'q29-5',
      question: 'Which gNMI subscription mode pushes an update immediately when a BGP neighbor flaps or an interface goes down?',
      options: [
        'GETBULK',
        'ON_CHANGE',
        'SYN_FLOOD',
        'AUTH_PRIV',
      ],
      correctIndex: 1,
      explanation: 'gNMI ON_CHANGE streams event-driven Protobuf notifications immediately on state change, while SAMPLE pushes periodic counter intervals.',
    },
    {
      id: 'q29-6',
      question: 'Why does Cilium/Hubble prefer BPF_MAP_TYPE_RINGBUF over legacy per-CPU perf buffers for eBPF flow events?',
      options: [
        'It automatically converts SNMPv2c traps into IPFIX',
        'It encrypts traffic with post-quantum ML-DSA certificates',
        'It routes packets across BGP peers without an IP stack',
        'It provides a shared cross-CPU ordered variable-size queue with lower memory and wakeup overhead',
      ],
      correctIndex: 3,
      explanation: 'BPF_MAP_TYPE_RINGBUF eliminates fragmented per-CPU memory waste, preserves event ordering across CPUs, and reduces user-space polling overhead under high PPS.',
    },
  ],
  challenge: {
    id: 'ch29',
    title: 'Telemetry Stack Audit & Flow Scaling',
    scenario: 'Review a mixed campus-and-Kubernetes telemetry pipeline to replace legacy SNMP, verify IPFIX export defaults, compute sampled flow volume, and select the right eBPF event queue.',
    artifactLabel: 'telemetry-audit.log',
    artifact: `[Legacy Switch Polling]
  proto: SNMPv2c community="public" (UDP 161/162) -> CRITICAL
  target: upgrade to SNMPv3 USM level providing auth + AES encryption: <LEVEL>

[Edge Flow Collector]
  standard: IPFIX (RFC 7011) -> default collector port <PORT>
  sampling_ratio: 1:500   exported_sampled_bytes: 12,400
  estimated_actual_bytes: 12,400 * 500 = <TOTAL_BYTES>

[Kubernetes Node Agent - Cilium / Hubble]
  hooks: socket + TC + XDP
  event_queue: shared cross-CPU eBPF buffer replacing perf_event_array -> <MAP_TYPE>`,
    hint: 'Use authPriv for SNMPv3 integrity+encryption; IPFIX defaults to port 4739; 12400 * 500 = 6200000; modern eBPF uses BPF_MAP_TYPE_RINGBUF.',
    fields: [
      {
        id: 'f1',
        label: 'SNMPv3 USM security level combining authentication and encryption',
        placeholder: 'e.g. authPriv',
        match: ['authpriv', 'auth_priv', 'auth priv'],
      },
      {
        id: 'f2',
        label: 'Default IPFIX (RFC 7011) collector port',
        placeholder: 'e.g. 4739',
        match: ['4739', 'udp 4739', 'tcp 4739'],
      },
      {
        id: 'f3',
        label: 'Estimated actual bytes (12,400 sampled bytes at 1:500 ratio)',
        placeholder: 'e.g. 6200000',
        match: ['6200000', '6,200,000', '6200000 bytes', '6.2mb', '6.2 mb'],
      },
      {
        id: 'f4',
        label: 'Modern eBPF shared cross-CPU event buffer map type',
        placeholder: 'e.g. ringbuf',
        match: ['ringbuf', 'bpf_map_type_ringbuf', 'bpf ringbuf', 'bpf ring buffer'],
      },
    ],
  },
};
