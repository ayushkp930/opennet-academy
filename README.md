<div align="center">

<img src="./public/favicon.svg" alt="OpenNet Academy Logo" width="68" height="68" />

# OpenNet Academy

**A 100% Free, Open-Access, Strictly Sequential 30-Step Computer Networking & Cybersecurity Mastery Platform — Featuring 10 Live Interactive Simulations.**

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-OpenNet_Academy-D9F269?style=for-the-badge&logo=githubpages&logoColor=0D0E10)](https://ayushkp930.github.io/opennet-academy/)
[![Curriculum](https://img.shields.io/badge/Curriculum-30_Steps_·_150_Slides_·_184_MCQs-22D3EE?style=for-the-badge)](https://ayushkp930.github.io/opennet-academy/#/learn)
[![Visual Lab](https://img.shields.io/badge/Visual_Lab-10_Live_Simulators-A855F7?style=for-the-badge)](https://ayushkp930.github.io/opennet-academy/#/learn?tab=lab)
[![Certificate](https://img.shields.io/badge/Certificate-SHA--256_+_QR_Verified-34D399?style=for-the-badge)](https://ayushkp930.github.io/opennet-academy/#/verify)

![React 18](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=white)
![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase Auth & RLS](https://img.shields.io/badge/Supabase-PKCE_Auth_+_RLS-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/Deploy-GitHub_Pages_CI%2FCD-2088FF?style=flat-square&logo=githubactions&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-D9F269?style=flat-square)](./LICENSE)

<br />

### Network Command Dashboard (Live PacketFlow, Daily Streak & Mastery Telemetry)

<img src="./docs/screenshots/dashboard.png" alt="OpenNet Academy Network Command Dashboard with live PacketFlow animation, Daily Streak heatmap, Master Gate Queue, and Mastery charts" width="100%" />

<p>
  <a href="https://ayushkp930.github.io/opennet-academy/"><strong>🚀 Launch Live App</strong></a> ·
  <a href="https://ayushkp930.github.io/opennet-academy/#/learn?tab=lab"><strong>🧪 Try Visual Lab</strong></a> ·
  <a href="https://ayushkp930.github.io/opennet-academy/#/verify"><strong>🔐 Verify Certificate</strong></a> ·
  <a href="#-quick-start-local"><strong>💻 Run Locally</strong></a>
</p>

</div>

---

## ✨ Why This Project Stands Out

**OpenNet Academy** transforms computer networking from passive text walls into a **dark matte-obsidian command center** built for real engineering depth — from binary subnetting and VLAN tagging all the way to **eBPF/XDP**, **Post-Quantum TLS (`X25519MLKEM768`)**, **Blockchain P2P (`libp2p` / GossipSub)**, **Control Plane internals**, **Telemetry**, and **India's DPDP Act 2023**.

| Highlight | What It Demonstrates |
| :--- | :--- |
| **Strict 3-Gate Sequential Engine** | Step `N` stays locked (including URL-route guards) until Step `N-1` passes **100% slides + ≥80% quiz + hands-on challenge**. |
| **10 Live Interactive Simulations** | GPU-friendly SVG/JS timelines with `Play/Pause`, `Step`, `0.5x–2x` speed, `prefers-reduced-motion` support, live event logs & `FaultInjectorBar`. |
| **Editable `PacketBuilderSandbox`** | Live IPv4 header editor (`Src/Dst IP`, `Protocol`, `DSCP`, `Port`, `TTL`, `MTU`, `DF`, `TCP Flags`) with real-time **LPM, ACL, QoS & MTU** hop tracing. |
| **Hardened Auth & Cloud Sync** | Full `/login` gate with **Email + Password**, **Sign Up**, **Magic Link OTP**, **GitHub OAuth (PKCE)**, **Set/Change Password**, and **Continue as Guest**. |
| **Zero-PII Certificate Verification** | One hard-earned Master Certificate (`ONA-MASTER-XXXXXX`) backed by **SHA-256 hash**, **QR code**, **PNG/PDF export**, and public non-PII Supabase lookup. |
| **Performance & Code Splitting** | All 30 step modules and Visual Lab chunks are **lazy-loaded via `React.lazy` & dynamic imports** — fast initial loads on GitHub Pages. |
| **Daily Learning Streak** | Timezone-safe (`YYYY-MM-DD`) streak tracking with live 14-day heatmap, longest streak tracking, and top-strip KPI telemetry pills. |

---

## 📸 Live Simulations & Interface Gallery

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Interactive PacketBuilder Sandbox (Live 4-Hop Trace)</strong><br /><br />
      <img src="./docs/screenshots/packet-builder.png" alt="PacketBuilder Sandbox evaluating Src/Dst IP, DSCP QoS, ACLs, MTU 1500, and FaultInjectorBar across 4 hops" width="100%" />
      <sub>Edit headers live and test <em>HTTPS OK</em>, <em>Blocked Telnet :23</em>, <em>MTU Blackhole 1500B</em>, <em>TTL Expiry</em>, and <em>VoIP RTP (EF 46)</em>.</sub>
    </td>
    <td width="50%" align="center">
      <strong>OSI 7-Layer Live Encapsulation &amp; Decapsulation</strong><br /><br />
      <img src="./docs/screenshots/osi-simulation.png" alt="OSI 7-Layer Live Encapsulation simulation mid-stack wrapping HTTP Data, TLS 1.3, SID, and TCP Header" width="100%" />
      <sub>Watch glowing headers wrap (<code>L7 → L1</code>) &amp; strip (<code>L1 → L7</code>), toggle <em>Corrupt L2 Checksum</em>, and inspect live terminal logs.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>NIST CSF 2.0 — 6-Function Cyber Resilience Wheel</strong><br /><br />
      <img src="./docs/screenshots/nist-csf-simulation.png" alt="NIST CSF 2.0 6-Function Cyber Resilience Wheel highlighting RECOVER with Fault Injector and Live Event Log" width="100%" />
      <sub>Switch between <em>Ransomware</em> &amp; <em>Supply Chain</em> incidents and toggle telemetry blind spots across <code>Govern → Recover</code>.</sub>
    </td>
    <td width="50%" align="center">
      <strong>30-Step Strictly Sequential Learning Board</strong><br /><br />
      <img src="./docs/screenshots/learning-board.png" alt="30-Step strictly sequential Learning Path Board with Active, Completed, and Locked Queue columns" width="100%" />
      <sub>Ambient-wash <code>Board</code>, full-width <code>List</code>, and embedded <code>Visual Lab</code> views with zero paywalls and zero shortcuts.</sub>
    </td>
  </tr>
</table>

---

## 🧪 Visual Lab — All 10 Interactive Tools

Every simulation inside **`#/learn?tab=lab`** embeds the shared **`FaultInjectorBar`** (`Healthy`, `Link Down`, `MTU Blackhole`, `DNS Failure`, `Policy Violation`), a synchronized `JetBrains Mono` **Live Event Log Terminal**, and strict `prefers-reduced-motion` compliance.

| # | Tool / Framework | What Learners Simulate Live |
| :-: | :--- | :--- |
| 1 | **PacketBuilder Sandbox** | Edit IPv4 headers, DSCP queues, TTL, packet size, `DF`, and TCP flags with 4-hop LPM/ACL/MTU tracing |
| 2 | **OSI Model (7 Layers)** | Header wrapping (`HTTP` → `TLS` → `SID` → `TCP` → `IP` → `MAC+FCS` → `Bits`) + FCS corruption test |
| 3 | **TCP/IP Model (4 Layers)** | OSI mapping + `TCP` 3-way handshake retransmission vs `UDP` loss toggle |
| 4 | **PCI-DSS v4.0** | Payment PAN masking (`4111-...` → `TOK_9X8A`), TLS 1.3 flow & plaintext PAN violation alert |
| 5 | **GDPR (EU Privacy)** | Consent banner, Right to Erasure cascade & 72-hour breach notification timer |
| 6 | **HIPAA (Healthcare)** | MFA + RBAC gate, encrypted ePHI vault, unauthorized role block & immutable SIEM audit |
| 7 | **ISO/IEC 27001** | Glowing circular `Plan → Do → Check → Act` ISMS cycle & Annex A risk reduction |
| 8 | **SOC 2 Type II** | 5 Trust Services Criteria continuous evidence flow + offboarding exception simulation |
| 9 | **NIST CSF 2.0** | 6-function wheel (`Govern → Identify → Protect → Detect → Respond → Recover`) + gap toggle |
| 10 | **India DPDP Act 2023** | Itemized consent notice, Consent Manager withdrawal/erasure & DPB breach reporting |

---

## 📚 Complete 30-Step Curriculum

`30 Steps` · `150 Interactive Slides` · `184 Quiz Questions (≥80% pass gate)` · `30 Hands-On Challenges` · `9 PacketFlow Presets` · **Live IPv4 Subnet Calculator** inside Step 3 · **Command Cheat-Sheet Drawer** accessible anywhere.

<details>
<summary><strong>Click to expand all 30 sequential steps</strong></summary>

| Step | Topic | Key Focus |
| :-: | :--- | :--- |
| 01 | Networking Basics & Topologies | LAN/WAN, topologies, bandwidth vs latency, core hardware |
| 02 | OSI & TCP/IP Encapsulation | 7 vs 4 layers, PDUs, headers, encapsulation/decapsulation |
| 03 | Binary, IPv4, CIDR & Subnetting | Binary math, RFC 1918, VLSM + **Live Subnet Calculator** |
| 04 | Switching, MAC, ARP & VLANs | CAM tables, ARP exchange, Ethernet frames, 802.1Q trunks |
| 05 | Routing, Gateways & NAT/PAT | Longest prefix match, default gateway, NAT overload |
| 06 | Transport Layer: TCP vs UDP | 3-way handshake, sequence numbers, flow/congestion control |
| 07 | Ports, Sockets, DNS, DHCP & HTTP | DoH/DoT, DHCP DORA, well-known ports, socket pairs |
| 08 | IPv6 Addressing & Neighbor Discovery | 128-bit prefixes, SLAAC, DHCPv6, NDP, Dual-Stack |
| 09 | Wireless (Wi-Fi 6E/7 MLO) & 5G/NTN | RF dBm/SNR, 6 GHz 320 MHz, MLO, 5G core, satellite NTN |
| 10 | QUIC, HTTP/3 & Connection Migration | 0/1-RTT UDP transport, Wi-Fi → 5G CID migration |
| 11 | WAN, VPNs (IPsec, WireGuard) & SD-WAN | IKEv2 ESP, Noise protocol, underlay vs overlay steering |
| 12 | Load Balancing, Reverse Proxies, CDN & Anycast | L4/L7 balancers, DSR, Envoy/nginx, BGP Anycast |
| 13 | Cloud VPCs & AI Data Center Fabrics | VPC/TGW/PrivateLink, Spine-Leaf Clos, SONiC, RoCEv2 |
| 14 | Linux Networking, Wireshark & Forensics | `iproute2`, `ss`, `tcpdump`, Wireshark filters, MTU blackholes |
| 15 | Kernel Networking: eBPF & XDP Fast Path | `sk_buff` overhead, `XDP_DROP/TX/REDIRECT`, verifier, Cilium |
| 16 | Firewalls, RPKI, Zero Trust & AI-Agent NHI | NGFW, BGP RPKI ROV, SASE/ZTNA, non-human identities |
| 17 | Network Automation (Netmiko, Ansible, GitOps) | Python Netmiko, NAPALM diffs, RESTCONF/YANG, CI/CD |
| 18 | Cryptography: Symmetric, Asymmetric & Hashing | AES-GCM, ChaCha20, X25519, SHA-256/HMAC, nonce safety |
| 19 | PKI, Certificates & TLS 1.3 (0-RTT, mTLS) | X.509 chains, OCSP stapling, 0-RTT replay risk, mTLS |
| 20 | Post-Quantum Networking (ML-KEM & ML-DSA) | Harvest-Now-Decrypt-Later, `X25519MLKEM768`, crypto-agility |
| 21 | Distributed Systems & Consensus | CAP/FLP, partial synchrony, PoW/PoS finality, BFT |
| 22 | Blockchain P2P: libp2p, DHT & GossipSub | Multiaddr, Kademlia XOR DHT, GossipSub mesh, DCUtR |
| 23 | L2 Rollups, RPC Security & Eclipse/Sybil Defense | Sequencer/DA flows, JSON-RPC limits, peer diversity |
| 24 | Outage Forensics & Multi-Layer Triage | Multi-layer incident response playbooks & root-cause triage |
| 25 | L2/L3 Control Plane: STP, OSPF, BGP, VRF & ECMP | RSTP root election, OSPF multi-area, BGP attributes, VRF-Lite |
| 26 | Transport Internals: CUBIC, BBR, SACK & Bufferbloat | Loss vs BDP control, SACK, PMTUD, `fq_codel` / CAKE |
| 27 | Trust & Plumbing: DNSSEC, NTP/PTP, 802.1X & mTLS | DNSSEC chain, NTS/PTP sync, 802.1X NAC, SPIFFE identity |
| 28 | Specialized Fabrics: Storage, Multicast, VoIP & Fiber | iSCSI/NFS/SMB, IGMP/PIM, RTP jitter, PoE 802.3bt, SMF/MMF |
| 29 | Telemetry: SNMP, NetFlow/IPFIX & eBPF Flow Logs | SNMPv3, IPFIX sampling tradeoffs, gNMI streaming, RingBuf |
| 30 | Governance: SOC 2, NIST CSF, India DPDP & Capstone | SOC 2 TSC, NIST CSF 2.0, India DPDP Act 2023 + Final Capstone |

</details>

---

## 🏗️ Architecture & Security Design

```mermaid
flowchart LR
    U[Learner Browser] --> GP[GitHub Pages Static SPA<br/>HashRouter + CSP]
    GP --> GATE{Session or<br/>Guest Mode?}
    GATE -->|First Visit| LOGIN["/login Smart Auth<br/>Password · Sign Up · Magic Link · GitHub PKCE · Guest"]
    GATE -->|Authenticated / Guest| DASH[Network Command Dashboard<br/>Lazy Step 01–30 Chunks + Visual Lab]
    U -->|Public QR Scan| VER["/verify/:certId<br/>Always Public, Zero Login Wall"]

    DASH -->|PKCE OAuth / Magic Link / Password| SUPA[Supabase Auth]
    DASH -->|User-Scoped CRUD via apikey + User JWT| RLS[(Postgres + Strict RLS)]
    RLS --> T1[step_progress<br/>steps 1–30 private]
    RLS --> T2[master_certificates<br/>steps_completed = 30 private]
    T2 -->|private schema trigger| T3[certificate_verifications<br/>public read, ZERO email/user_id]
    VER -->|Anon Read Only| T3
```

### Security & Engineering Hygiene
- **Zero raw tokens in custom `localStorage`:** Supabase SDK manages PKCE (`flowType: 'pkce'`) sessions exclusively.
- **Opaque `sb_publishable_*` key compatibility:** Uses `@supabase/supabase-js` v2.120+ so publishable keys are sent exclusively in the `apikey` header (never `Authorization: Bearer`).
- **Hardened Postgres RLS (`supabase/schema.sql`):**
  - Explicit `TO authenticated` / `TO anon` policies — no `auth.role()`.
  - `(select auth.uid())` wrapped predicates for initPlan caching.
  - Non-PII public verification table (`certificate_verifications`) populated via a `security definer` trigger inside a non-exposed `private` schema with `auth.uid()` guard and empty `search_path`.
- **Static GitHub Pages CSP (`index.html`):** Blocks inline scripts and plugins; permits only self, Google Fonts, and `https://*.supabase.co` / `wss://*.supabase.co`.
- **Graceful Local Fallback:** Runs cleanly in **Guest / Local Learning Mode** whenever Supabase environment variables are absent — never fakes cloud-verified certificates.
- **Global Sign-Out:** Supports `scope: 'global'` session revocation across devices and immediately clears local drafts.

---

## 💻 Quick Start (Local)

```bash
# 1. Clone the repository
git clone https://github.com/ayushkp930/opennet-academy.git
cd opennet-academy

# 2. Install dependencies
npm install

# 3. (Optional) Enable Supabase cloud sync & auth
cp .env.example .env.local
# Edit .env.local with your public VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
# (Never use service_role / secret keys in client apps!)

# 4. Run dev server
npm run dev

# 5. Build production bundle
npm run build
```

### Deploying to GitHub Pages
1. Run [supabase/schema.sql](./supabase/schema.sql) in your Supabase **SQL Editor**.
2. Set `Site URL` and `Redirect URLs` in **Supabase → Authentication → URL Configuration**.
3. Enable **GitHub OAuth** (and/or **Email**) in **Supabase → Authentication → Providers**.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **GitHub Repo → Settings → Secrets and variables → Actions → Variables**.
5. Push to `main` — [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) builds and publishes automatically to GitHub Pages.

---

## 📁 Project Structure

```text
opennet-academy/
├── .github/workflows/deploy.yml      # GitHub Pages CI/CD build & deploy
├── docs/screenshots/                 # Live captured README screenshots
├── public/favicon.svg                # Brand mark
├── supabase/schema.sql               # Hardened Postgres tables, RLS & trigger
└── src/
    ├── components/
    │   ├── simulations/              # VisualLab, PacketBuilderSandbox, FaultInjectorBar,
    │   │                             # OsiSim, TcpIpSim, PciDssSim, GdprSim, HipaaSim,
    │   │                             # Iso27001Sim, Soc2Sim, NistCsfSim, DpdpSim
    │   ├── PacketFlowAnimator.jsx    # 9 animated node-to-node packet presets
    │   ├── SlideViewer.jsx           # Interactive lessons + terminal copy blocks
    │   ├── QuizEngine.jsx            # ≥80% gate with explanations
    │   ├── ChallengeCard.jsx         # Regex/match hands-on lab verifier
    │   ├── SubnetCalculator.jsx      # Live IPv4/CIDR breakdown widget
    │   ├── CheatSheetDrawer.jsx      # Slide-over CLI & filter reference
    │   └── CertificateCard.jsx       # High-res PNG/PDF export + QR code
    ├── context/OpenNetContext.jsx    # State, Auth, Streak & Cloud Sync provider
    ├── data/steps/step01.js..30.js   # 30 lazy-loaded curriculum modules
    ├── pages/                        # LoginPage, HomePage, LearnPage, StepPage,
    │                                 # VerifyPage, AccountPage
    ├── services/                     # authService.js (PKCE) & syncService.js
    └── utils/                        # progress.js, streak.js, subnet.js, crypto.js
```

---

## 📄 License

This project is licensed under the **[MIT License](./LICENSE)** — free to use, learn from, modify, and share.

---

<div align="center">

### Built by [**@ayushkp930**](https://github.com/ayushkp930) · OpenNet Academy

**Explore the live academy → [ayushkp930.github.io/opennet-academy](https://ayushkp930.github.io/opennet-academy/)**

If you find this project helpful for learning networking or evaluating frontend/security engineering work, consider giving the repo a ⭐!

</div>
