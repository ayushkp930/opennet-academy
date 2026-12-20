export default {
  number: 15,
  slug: 'step15',
  title: 'Kernel Networking: eBPF & XDP Fast Path',
  preset: 'ebpf-xdp',
  hasSubnetCalc: false,
  objectives: [
    'Explain why sk_buff allocation bottlenecks high-rate packet processing and how XDP bypasses it.',
    'Differentiate XDP hook modes, the five return verdicts, verifier safety checks, and shared BPF maps.',
    'Describe how Cilium uses eBPF maps and socket hooks to replace O(N) iptables kube-proxy rules.',
  ],
  slides: [
    {
      id: 's15-1',
      title: 'Why sk_buff Struggles at Line Rate',
      summary: 'At 100 Gbps with 64-byte frames, Linux has under 7 nanoseconds per packet—far too fast to allocate sk_buff structs and walk iptables chains before dropping junk.',
      points: [
        'Packet budget math: 100 Gbps minimum-size Ethernet frames (~148.8 Mpps) leave ~6.7 ns per packet, so cache misses and allocations dominate CPU time.',
        'Legacy path cost: before iptables even inspects a DDoS packet, the kernel allocates a ~256-byte sk_buff descriptor, runs softirq scheduling, parses L2/L3/L4 headers, and walks linear Netfilter hooks.',
        'XDP entry point: eXpress Data Path executes a verified eBPF program inside the NIC driver RX ring buffer immediately upon packet arrival—before sk_buff allocation.',
        'Direct raw memory view: the program receives struct xdp_md with raw data and data_end pointers, rewriting or discarding frames straight in the DMA ring.',
      ],
      preset: 'ebpf-xdp',
      code: {
        label: 'XDP Context Pointers (C)',
        language: 'c',
        snippet: `struct xdp_md {
    __u32 data;      /* Start offset of raw frame bytes */
    __u32 data_end;  /* End offset (bounds-checked by verifier) */
    __u32 data_meta; /* Optional metadata preceding data */
    __u32 ingress_ifindex;
};`,
        output: 'Zero sk_buff allocation occurs when an XDP program returns XDP_DROP, XDP_TX, or XDP_REDIRECT.',
      },
    },
    {
      id: 's15-2',
      title: 'XDP Attachment Modes & Hardware Offload',
      summary: 'XDP trades universality for performance across three modes: SmartNIC offload, native driver hook, and generic sk_buff fallback.',
      points: [
        'XDP_OFFLOAD (offload): compiles eBPF bytecode straight onto programmable SmartNIC/DPU silicon, consuming zero host CPU cores with a smaller subset of supported BPF helpers.',
        'XDP_DRV (native): runs inside the NIC driver RX poll loop before sk_buff creation (supported by drivers like mlx5_core, i40e, ice, virtio_net), reaching tens of Mpps per core.',
        'XDP_SKB (generic): attaches inside the core kernel *after* sk_buff allocation as a portability fallback—ideal for development or virtual NICs, not line-rate DDoS defense.',
        'Operational visibility: bpftool net show and ip link show reveal which mode is attached to each interface so silent generic fallback never hides in production.',
      ],
      code: {
        label: 'Attaching Native XDP & Verifying Mode',
        language: 'bash',
        snippet: `ip link set dev eth0 xdp obj filter.o sec xdp && bpftool net show dev eth0`,
        output: `xdp:
eth0(2) driver id 87`,
      },
      callout: {
        tone: 'info',
        title: 'Watch for Silent Generic Fallback',
        text: 'Use xdpdrv instead of generic xdp flags when you want attachment to fail loudly rather than degrade into XDP_SKB on an unsupported NIC driver.',
      },
    },
    {
      id: 's15-3',
      title: 'The Five XDP Return Verdicts',
      summary: 'Every XDP invocation concludes with one of five integer verdicts determining whether the frame is dropped, forwarded up the stack, bounced back, redirected, or aborted.',
      points: [
        'XDP_DROP: recycles the RX ring buffer frame immediately—the primary weapon for volumetric SYN/UDP amplification floods.',
        'XDP_PASS: hands the (optionally modified) frame up into normal kernel sk_buff networking, routing, sockets, and TCP.',
        'XDP_TX: pushes the modified frame straight back out the same ingress NIC, powering ultra-fast L4 Direct Server Return (DSR) load balancers like Meta Katran.',
        'XDP_REDIRECT: steers frames to another NIC (DEVMAP), a target CPU core (CPUMAP), or zero-copy userspace AF_XDP sockets (XSKMAP).',
        'XDP_ABORTED: drops the frame AND fires the xdp:xdp_exception tracepoint to flag unexpected bugs—never use it for intentional policy drops.',
      ],
      code: {
        label: 'Minimal Bounds-Checked XDP Dropper (C)',
        language: 'c',
        snippet: `SEC("xdp")
int drop_icmp(struct xdp_md *ctx) {
    void *data     = (void *)(long)ctx->data;
    void *data_end = (void *)(long)ctx->data_end;
    struct ethhdr *eth = data;
    if ((void *)(eth + 1) > data_end)
        return XDP_PASS;
    if (eth->h_proto == bpf_htons(ETH_P_IP)) {
        struct iphdr *ip = (void *)(eth + 1);
        if ((void *)(ip + 1) > data_end)
            return XDP_PASS;
        if (ip->protocol == IPPROTO_ICMP)
            return XDP_DROP;
    }
    return XDP_PASS;
}`,
        output: 'Compiled with: clang -O2 -g -target bpf -c drop_icmp.c -o filter.o',
      },
    },
    {
      id: 's15-4',
      title: 'BPF Verifier, JIT Compiler & Maps',
      summary: 'The in-kernel verifier mathematically proves memory safety and termination before JIT-compiling eBPF bytecode, while maps share state lock-free with userspace.',
      points: [
        'Static safety proof: before loading, the BPF verifier walks every branch to reject out-of-bounds packet reads, null dereferences, stack overflows (512-byte stack limit), and unbounded loops.',
        'Mandatory bounds check: every header dereference must be preceded by a comparison proving ptr + sizeof(*hdr) <= data_end or the kernel returns Permission denied.',
        'Native JIT speed: once verified, the kernel JIT-compiles eBPF bytecode into native x86_64 or arm64 instructions so packet callbacks run without interpreter overhead.',
        'Shared BPF maps: HASH, LPM_TRIE (longest-prefix CIDR blocklists), PERCPU_ARRAY (lock-free per-core counters), and RINGBUF stream telemetry between kernel and Go/Rust/Python control planes.',
      ],
      code: {
        label: 'Inspecting Live Programs & Maps',
        language: 'bash',
        snippet: `bpftool prog list name drop_icmp && bpftool map dump id 42`,
        output: `87: xdp  name drop_icmp  tag a1f2c904e8123b0d  gpl
[{ "key": "198.51.100.0/24", "value": 1844201 }]`,
      },
      callout: {
        tone: 'warning',
        title: 'Per-CPU Maps Beat Shared Locks',
        text: 'Using a single global ARRAY counter at 20 Mpps creates severe CPU cache-line bouncing; PERCPU_ARRAY gives each core its own slot and userspace sums them lazily.',
      },
    },
    {
      id: 's15-5',
      title: 'eBPF in Production: Cilium & kube-proxy Replacement',
      summary: 'Cilium replaces linear O(N) Kubernetes iptables rules with O(1) eBPF hash map lookups, socket-level NAT, and rich Hubble identity observability.',
      points: [
        'Why iptables degrades: kube-proxy creates sequential chains growing with every Service and Endpoint; thousands of rules add latency and trigger slow atomic rule rewrites on pod churn.',
        'O(1) load balancing: Cilium stores ClusterIP backends inside cilium_lb4_services_v2 eBPF maps so service forwarding stays constant-time even at 10,000+ services.',
        'Socket-level DNAT: cgroup connect4/connect6 hooks translate ClusterIP to a healthy pod IP once at connect() time, eliminating per-packet NAT rewriting in the data path.',
        'Identity-aware policy & Hubble: attaches policies to numeric security identities rather than volatile pod IPs, while streaming L3/L4/L7 flow events over BPF ring buffers.',
      ],
      code: {
        label: 'Checking Cilium eBPF Load-Balancer State',
        language: 'bash',
        snippet: `cilium status --brief && cilium bpf lb list | head -n 4`,
        output: `OK
SERVICE ADDRESS        BACKEND ADDRESS (REVNAT_ID) (SLOT)
10.96.0.1:443/TCP      10.0.1.12:6443 (1) (1)   [active]`,
      },
    },
  ],
  quiz: [
    {
      id: 'q15-1',
      question: 'Why can native XDP drop DDoS packets vastly faster than iptables running on the same server?',
      options: [
        'XDP compresses packets with gzip inside userspace.',
        'XDP disables Ethernet CRC checks in the switch ASIC.',
        'XDP executes inside the NIC driver RX ring before allocating sk_buff or traversing the kernel network stack.',
        'XDP routes every packet through an HTTP reverse proxy first.',
      ],
      correctIndex: 2,
      explanation: 'Skipping sk_buff allocation, softirq scheduling, and Netfilter chain traversal lets native XDP discard millions of packets per second per core.',
    },
    {
      id: 'q15-2',
      question: 'Which XDP verdict sends a rewritten packet straight back out the same interface on which it arrived, enabling Direct Server Return (DSR) load balancers?',
      options: [
        'XDP_TX',
        'XDP_PASS',
        'XDP_DROP',
        'XDP_ABORTED',
      ],
      correctIndex: 0,
      explanation: 'XDP_TX transmits the frame back out the ingress interface directly from the driver fast path, which Layer-4 DSR load balancers like Katran rely on.',
    },
    {
      id: 'q15-3',
      question: 'How does XDP_ABORTED differ operationally from XDP_DROP?',
      options: [
        'XDP_ABORTED restarts the NIC driver automatically.',
        'XDP_ABORTED sends an ICMP Destination Unreachable message.',
        'XDP_ABORTED redirects the packet to userspace AF_XDP sockets.',
        'Both drop the frame, but XDP_ABORTED also raises the xdp:xdp_exception tracepoint to signal an unexpected program error.',
      ],
      correctIndex: 3,
      explanation: 'XDP_DROP is the clean intentional discard verdict; XDP_ABORTED indicates an error condition and triggers monitoring via the xdp:xdp_exception tracepoint.',
    },
    {
      id: 'q15-4',
      question: 'Why does the Linux BPF verifier reject loading an XDP program that reads eth->h_proto without first checking bounds against data_end?',
      options: [
        'Ethernet headers are encrypted by default inside eBPF.',
        'The verifier must statically prove every packet memory dereference stays within [data, data_end] to prevent kernel out-of-bounds reads.',
        'Only AF_XDP programs are allowed to inspect h_proto.',
        'eth->h_proto is only valid after sk_buff allocation.',
      ],
      correctIndex: 1,
      explanation: 'To keep in-kernel programs memory-safe, the verifier requires an explicit check verifying ptr + sizeof(*hdr) <= data_end before dereferencing packet bytes.',
    },
    {
      id: 'q15-5',
      question: 'Why is BPF_MAP_TYPE_PERCPU_ARRAY preferred over BPF_MAP_TYPE_ARRAY for packet-drop counters at 20 Mpps?',
      options: [
        'PERCPU_ARRAY automatically syncs counters to S3.',
        'ARRAY maps cannot store 64-bit integers.',
        'Each CPU core updates its own dedicated slot, eliminating atomic contention and cross-core cache-line bouncing.',
        'PERCPU_ARRAY bypasses the BPF verifier.',
      ],
      correctIndex: 2,
      explanation: 'Per-CPU maps avoid lock/atomic contention across RX queues on different cores; userspace sums the per-CPU values only when polling metrics.',
    },
    {
      id: 'q15-6',
      question: 'How does Cilium improve Kubernetes Service forwarding compared to iptables-based kube-proxy?',
      options: [
        'It uses O(1) eBPF hash map lookups and cgroup socket-level connect hooks instead of sequential O(N) iptables chains.',
        'It puts every Pod into the same L2 flat VLAN with static ARP.',
        'It routes all ClusterIP traffic out through a cloud NAT Gateway.',
        'It replaces TCP with raw Ethernet frames inside the cluster.',
      ],
      correctIndex: 0,
      explanation: 'Cilium avoids linear rule traversal and costly full-table iptables rewrites by looking up backends in eBPF maps and translating destinations at socket connect() time.',
    },
  ],
  challenge: {
    id: 'ch15',
    title: 'Fix a Verifier Rejection & Choose XDP Mode',
    scenario: 'An SRE wrote an XDP program to drop an NTP amplification flood (UDP/123) on a host using an mlx5_core NIC without SmartNIC eBPF offload. Loading failed with a verifier error. Inspect the snippet and diagnostics.',
    artifactLabel: 'Verifier Log & NIC Driver Info',
    artifact: `NIC: eth0 | driver=mlx5_core (supports native driver hook; SmartNIC eBPF offload unavailable)

SEC("xdp")
int drop_ntp_amp(struct xdp_md *ctx) {
    void *data     = (void *)(long)ctx->data;
    void *data_end = (void *)(long)ctx->data_end;
    struct ethhdr *eth = data;
    // missing bounds check!
    if (eth->h_proto != bpf_htons(ETH_P_IP))
        return XDP_PASS;
    ...
    return /* ??? drop NTP flood cleanly */;
}

Verifier output:
  R1=pkt(id=0,off=0,r=0,imm=0) R2=pkt_end(...)
  invalid access to packet, off=12 size=2, R1(id=0,off=0,r=0)`,
    hint: 'Compare (void *)(eth + 1) against the upper-boundary pointer in xdp_md, pick the clean drop verdict (not abort), and choose the highest-performance supported XDP mode (drv, skb, or offload).',
    fields: [
      {
        id: 'f1',
        label: 'Upper-boundary pointer required in the missing bounds check',
        placeholder: 'e.g., data_end',
        match: ['data_end', 'ctx->data_end'],
      },
      {
        id: 'f2',
        label: 'XDP verdict to discard NTP flood frames cleanly without xdp_exception',
        placeholder: 'e.g., XDP_DROP',
        match: ['XDP_DROP', 'xdp_drop'],
      },
      {
        id: 'f3',
        label: 'Best supported XDP mode for mlx5_core here (drv, skb, or offload)',
        placeholder: 'e.g., drv',
        match: ['drv', 'xdp_drv', 'XDP_DRV', 'native'],
      },
    ],
  },
};
