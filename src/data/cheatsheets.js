export const CHEATSHEETS = [
  {
    id: 'core-cli',
    title: 'Core Diagnostics',
    code: `ip -c addr show                 # Interfaces & IPs
ip -c route show table all      # RIB & policy tables
ip -c neigh show                # ARP / IPv6 NDP cache
ss -tulnp                       # Listening sockets & PIDs
mtr -rwzbc 20 1.1.1.1           # Loss + latency per hop
ping -M do -s 1472 198.51.100.1 # PMTUD MTU test (1500B)`,
  },
  {
    id: 'wireshark',
    title: 'Wireshark / tshark',
    code: `tcp.analysis.retransmission
tcp.analysis.zero_window
icmp.type == 3 && icmp.code == 4
dns.flags.response == 1 && dns.flags.rcode != 0
tls.handshake.type == 1
quic.long.packet_type == 0
bgp.type == 3`,
  },
  {
    id: 'quic-ebpf',
    title: 'QUIC, TLS & eBPF/XDP',
    code: `curl --http3-only -I https://cloudflare-quic.com
openssl s_client -connect example.com:443 -groups X25519MLKEM768
sudo bpftool prog show
sudo bpftool net list
sudo ip link set dev eth0 xdp obj xdp_drop.o sec xdp`,
  },
  {
    id: 'cidr-ports',
    title: 'CIDR & Key Ports',
    code: `/32 = 1 host   /31 = 2 P2P    /30 = 2 usable   /29 = 6 usable
/28 = 14       /27 = 30       /26 = 62         /25 = 126
/24 = 254      /23 = 510      /22 = 1,022      /16 = 65,534

22 SSH | 53 DNS | 67/68 DHCP | 179 BGP | 443 HTTPS/QUIC/DoH
500/4500 IKEv2 | 830 NETCONF | 4789 VXLAN | 51820 WireGuard
9000/30303 P2P libp2p / devp2p`,
  },
];
