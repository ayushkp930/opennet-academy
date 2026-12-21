<div align="center">

<img src="./public/favicon.svg" alt="OpenNet Academy Logo" width="68" height="68" />

# OpenNet Academy

**A 100% Free, Open-Access, Strictly Sequential 30-Step Computer Networking & Cybersecurity Studio — Featuring an Interactive Packet Tracer Lab, 10 Live Simulations, and Break-to-Learn Outage Drills.**

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-OpenNet_Academy-D9F269?style=for-the-badge&logo=githubpages&logoColor=070D19)](https://ayushkp930.github.io/opennet-academy/)
[![1-Min Demo Video](https://img.shields.io/badge/WATCH_DEMO-1_Min_MP4_Tour-22D3EE?style=for-the-badge&logo=youtube&logoColor=070D19)](https://github.com/ayushkp930/opennet-academy/blob/main/docs/media/opennet-demo-1min.mp4)
[![Visual Lab](https://img.shields.io/badge/Visual_Lab-10_Live_Simulators-A855F7?style=for-the-badge)](https://ayushkp930.github.io/opennet-academy/#/learn?tab=lab)
[![Certificate](https://img.shields.io/badge/Certificate-SHA--256_+_QR_Verified-34D399?style=for-the-badge)](https://ayushkp930.github.io/opennet-academy/#/verify)

![React 18](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=white)
![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase Auth & RLS](https://img.shields.io/badge/Supabase-PKCE_OTP_+_RLS-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![OWASP Hardened](https://img.shields.io/badge/Security-OWASP_Hardened_·_0_Vulns-10B981?style=flat-square)
![GitHub Actions](https://img.shields.io/badge/Deploy-GitHub_Pages_CI%2FCD-2088FF?style=flat-square&logo=githubactions&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-D9F269?style=flat-square)](./LICENSE)

<br />

### 🎬 Live Simulation Tour (1-Minute Walkthrough Preview)

<img src="./docs/screenshots/live-demo-preview.gif" alt="OpenNet Academy animated demo touring the Studio Dashboard, Packet Tracer Lab, OSI 7-Layer Encapsulation, PacketBuilder Sandbox, Break-to-Learn Outage Drill, and 30-Step Learning Path" width="100%" />

<p>
  <a href="https://github.com/ayushkp930/opennet-academy/blob/main/docs/media/opennet-demo-1min.mp4"><strong>🎥 Watch / Download Full 60s HD Video (MP4 · 1.2 MB)</strong></a> ·
  <a href="https://ayushkp930.github.io/opennet-academy/"><strong>🚀 Launch Live App</strong></a> ·
  <a href="https://ayushkp930.github.io/opennet-academy/#/tracer"><strong>🔌 Packet Tracer Lab</strong></a> ·
  <a href="https://ayushkp930.github.io/opennet-academy/#/learn?tab=lab"><strong>🧪 Visual Lab</strong></a> ·
  <a href="https://ayushkp930.github.io/opennet-academy/#/verify"><strong>🔐 Verify Certificate</strong></a>
</p>

</div>

---

## 🎥 1-Minute Walkthrough Chapters

Recorded directly against the live production build (`1280×720`, H.264, `60.0s`, [`docs/media/opennet-demo-1min.mp4`](./docs/media/opennet-demo-1min.mp4)):

| Time | Scene | What You See |
| :-: | :--- | :--- |
| `0:00 – 0:06` | **Passwordless Login** | 2-step Magic Link + 6-digit Email OTP flow & one-click `Continue as Guest` |
| `0:06 – 0:15` | **OpenNet Studio Dashboard** | Collapsible sidebar, KPI pills, Streak heatmap & animated `PacketFlow` |
| `0:15 – 0:27` | **Packet Tracer Lab** | Load `DMZ + Firewall`, open Node Inspector, run live hop-by-hop `Trace Packet` |
| `0:27 – 0:36` | **OSI 7-Layer Live Sim** | Glowing encapsulation stack + live `Edit Controls` (TLS, TTL, Port) |
| `0:36 – 0:44` | **PacketBuilder Sandbox** | Edit IPv4 headers & trigger `MTU Blackhole` 4-hop evaluation |
| `0:44 – 0:52` | **Break-to-Learn Outage Drill** | `Asymmetric MTU Blackhole`, `Dual-Lane Baseline vs Fault`, `BlastRadiusSlider` |
| `0:52 – 1:00` | **30-Step Board & Verify** | Strict sequential lock board + public SHA-256 / QR Master Certificate verifier |

---

## ✨ What's Inside OpenNet Studio

**OpenNet Academy** replaces passive text walls with a **full-screen deep-navy interactive studio** (`#070D19` canvas + `#0E172A` frosted surfaces, collapsible `260px` sidebar → icon rail → mobile drawer) engineered from subnetting basics through **eBPF/XDP**, **Post-Quantum TLS (`X25519MLKEM768`)**, **Blockchain P2P (`libp2p` / GossipSub)**, **Control Plane internals**, **Telemetry**, and **India's DPDP Act 2023**.

| Pillar | Capabilities |
| :--- | :--- |
| **Interactive Packet Tracer Lab** | Drag-and-drop 7 device types (`PC`, `Switch`, `Router`, `Firewall`, `DNS`, `Web`, `ISP`), wire Ethernet/Fiber/Wireless cables, edit live IPs/VLANs/ACLs/MTUs/DNS A-records, trace real hop-by-hop packets (`ICMP`, `TCP 3-Way`, `DNS`, `HTTP/TLS`), 4 starter topologies, and prototype-safe JSON Export/Import. |
| **Break-to-Learn Outage Engine** | **7 real-world fault drills & case studies** (`Asymmetric MTU Blackhole`, `DNS SERVFAIL/Poisoning`, `BGP Route Flap`, `DHCP Exhaustion`, `NAT Exhaustion`, `Bad Firewall Push`, `BGP Route Leak`), **Dual-Lane Baseline vs. Fault** animation, **BlastRadiusSlider**, **BlindSymptomToggle** (Steps 13–30), **RollbackSideEffect** collateral traps, **Fix-First Verification**, **AttemptDiffViewer**, and a 3-line **Postmortem Builder**. |
| **10 Live Editable Simulators** | Single-row switcher + Left Sidebar access (**zero stacked 10-card wall!**), shared `FaultInjectorBar`, live `Edit Controls` drawer (`TTL`, `Dst Port`, `TLS 1.3`, `MFA`, `Audit Log`, `Risk Score`), synchronized `JetBrains Mono` logs, and `prefers-reduced-motion` support. |
| **Strict 3-Gate Sequential Path** | Step `N` stays locked (with URL route guards) until Step `N-1` passes **100% slides + ≥80% quiz + Fix-First verified challenge**. |
| **Passwordless Auth + Auto-Save** | Supabase Auth (`flowType: 'pkce'`) supporting **Email Magic Link + 6-digit OTP** (`HashRouter`-safe single `?code=` boot exchange), persistent auto-refreshing sessions, Guest Mode auto-merge, **zero raw JWTs in cookies**, and global sign-out (`scope: 'global'`). |
| **Single Master Certificate** | One hard-earned credential (`ONA-MASTER-XXXXXX`) minted **only server-side** via Postgres `SECURITY DEFINER` RPC after `30/30` steps complete — with SHA-256 hash, QR code, PNG/PDF export, neutral `"Enter your full name"` input, and non-PII public lookup. |

---

## 📸 Fresh Studio Screenshots & Live Simulations Gallery

### 1. OpenNet Studio — Network Command Dashboard
<img src="./docs/screenshots/dashboard.png" alt="OpenNet Studio Network Command Dashboard showing collapsible left sidebar, live PacketFlow animation with MAC A to GW frame, Master Gate Queue, and Mastery charts" width="100%" />

### 2. Full-Screen Labs, Simulations & Outage Drills

<table>
  <tr>
    <td width="50%" align="center">
      <strong>🔌 Interactive Packet Tracer Lab (DMZ + Firewall)</strong><br /><br />
      <img src="./docs/screenshots/packet-tracer-lab.png" alt="Packet Tracer Lab showing DMZ + Firewall topology, animated HTTP packet pulse, live Node Inspector editing DMZ-Web IP/VLAN/MAC, and hop-by-hop NAT/ACL trace log" width="100%" />
      <sub>4 one-click starter topologies · Live Node &amp; Cable Inspector · Real NAT, ACL, DNS &amp; MTU tracing.</sub>
    </td>
    <td width="50%" align="center">
      <strong>🔥 Break-to-Learn Outage Drill (Phase 1 &amp; 2)</strong><br /><br />
      <img src="./docs/screenshots/outage-drill.png" alt="Step 01 Outage Drill showing Asymmetric MTU Blackhole hop timeline, Blast Radius & Traffic Load slider, downstream impact chips, and Fix-First remediation choices" width="100%" />
      <sub>Dual-lane <code>Baseline vs Fault</code> · <code>BlastRadiusSlider</code> · Collateral traps · <code>AttemptDiffViewer</code> &amp; Postmortem.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>🛠️ PacketBuilder Sandbox (4-Hop Evaluator)</strong><br /><br />
      <img src="./docs/screenshots/packet-builder.png" alt="PacketBuilder Sandbox evaluating Src/Dst IP, DSCP AF21 QoS, ACL ACE 40, MTU 1500, and FaultInjectorBar across 4 hops" width="100%" />
      <sub>Edit headers live and test <em>HTTPS OK</em>, <em>Blocked Telnet :23</em>, <em>MTU Blackhole 1500B</em>, <em>TTL Expiry</em> &amp; <em>VoIP RTP</em>.</sub>
    </td>
    <td width="50%" align="center">
      <strong>🧬 OSI 7-Layer Live Encapsulation + Edit Controls</strong><br /><br />
      <img src="./docs/screenshots/osi-simulation.png" alt="OSI 7-Layer Live Encapsulation simulation mid-stack wrapping HTTP Data, TLS 1.3, and SID with live TTL/Port/TLS Edit Controls open" width="100%" />
      <sub>Headers wrap (<code>L7 → L1</code>) &amp; strip (<code>L1 → L7</code>) live · Toggle <em>TTL</em>, <em>Port</em>, <em>TLS 1.3</em> &amp; <em>Corrupt L2 Checksum</em>.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>🛡️ NIST CSF 2.0 — 6-Function Cyber Resilience Wheel</strong><br /><br />
      <img src="./docs/screenshots/nist-csf-simulation.png" alt="NIST CSF 2.0 6-Function Cyber Resilience Wheel highlighting IDENTIFY with FaultInjectorBar and Live Event Log" width="100%" />
      <sub>Switch between <em>Ransomware</em> &amp; <em>Supply Chain</em> scenarios and inject telemetry blind spots across <code>Govern → Recover</code>.</sub>
    </td>
    <td width="50%" align="center">
      <strong>🗺️ 30-Step Strictly Sequential Learning Board</strong><br /><br />
      <img src="./docs/screenshots/learning-board.png" alt="30-Step strictly sequential Learning Path Board showing Active, Completed, and Locked Queue columns inside OpenNet Studio" width="100%" />
      <sub><code>Board</code>, <code>List</code>, and full-focus <code>Visual Lab</code> views — zero paywalls, zero skipping ahead.</sub>
    </td>
  </tr>
</table>

### 3. Account, Passwordless Security & Master Certificate Vault
<img src="./docs/screenshots/account-security.png" alt="OpenNet Academy Account & Security view with 14-day streak heatmap, editable certificate full name, Passwordless Magic Link + 6-digit OTP sign-in, security controls, and Master Certificate Vault" width="100%" />

---

## 🧪 Visual Lab — All 10 Interactive Simulators

Accessible directly from the **Left Sidebar** or the single-row scrollable switcher inside **`#/learn?tab=lab`**. Every simulator embeds **`FaultInjectorBar`** (`Normal`, `Link Down`, `MTU Blackhole`, `DNS Fail`, `Policy Block`, plus `+6 Drills & Cases`), live **`Edit Controls`**, a `JetBrains Mono` **Event Log Terminal**, and strict `prefers-reduced-motion` support.

| # | Tool / Framework | What Learners Simulate & Edit Live |
| :-: | :--- | :--- |
| 1 | **PacketBuilder Sandbox** | IPv4 headers, DSCP queues, TTL, size, `DF`, TCP flags with 4-hop LPM/ACL/MTU tracing |
| 2 | **OSI Model (7 Layers)** | Header wrapping (`HTTP` → `TLS` → `SID` → `TCP` → `IP` → `MAC+FCS` → `Bits`) + FCS corruption |
| 3 | **TCP/IP Model (4 Layers)** | OSI mapping + `TCP` 3-way handshake retransmission vs `UDP` packet loss |
| 4 | **PCI-DSS v4.0** | PAN masking (`4111-...` → `TOK_9X8A`), TLS 1.3 flow & plaintext PAN violation alert |
| 5 | **GDPR (EU Privacy)** | Consent banner, Right to Erasure cascade & 72-hour breach notification timer |
| 6 | **HIPAA (Healthcare)** | MFA + RBAC gate, encrypted ePHI vault, unauthorized role block & immutable SIEM audit |
| 7 | **ISO/IEC 27001** | Circular `Plan → Do → Check → Act` ISMS cycle & Annex A risk reduction |
| 8 | **SOC 2 Type II** | 5 Trust Services Criteria continuous evidence flow + offboarding exception simulation |
| 9 | **NIST CSF 2.0** | 6-function wheel (`Govern → Identify → Protect → Detect → Respond → Recover`) + gap toggle |
| 10 | **India DPDP Act 2023** | Itemized consent notice, Consent Manager withdrawal/erasure & DPB breach reporting |

---

## 📚 Complete 30-Step Curriculum

`30 Steps` · `150 Interactive Slides` · `184 Quiz Questions (≥80% gate)` · `30 Hands-On Challenges` · `9 PacketFlow Presets` · **Live IPv4 Subnet Calculator** inside Step 3 · **Command Cheat-Sheet Drawer** available everywhere.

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

## 🏗️ Architecture & OWASP Security Design

```mermaid
flowchart LR
    U[Learner Browser] --> GP["GitHub Pages Static SPA<br/>HashRouter + Strict CSP"]
    GP --> BOOT["PKCE Boot Handler<br/>Single ?code= Exchange"]
    BOOT --> GATE{Session or<br/>Guest Mode?}
    GATE -->|First Visit| LOGIN["/login — 2-Step Passwordless<br/>Magic Link + 6-Digit OTP · Guest"]
    GATE -->|Signed In / Guest| STUDIO["OpenNet Studio<br/>Dashboard · Packet Tracer · 10 Labs · 30 Steps"]
    U -->|Public QR Scan| VER["/verify/:certId<br/>Always Public · Exact ID Only"]

    STUDIO -->|PKCE · Auto-Refresh| SUPA[Supabase Auth]
    STUDIO -->|User JWT + RLS| DB[(Postgres 17 + Strict RLS)]
    DB --> T1["profiles<br/>owner read/write"]
    DB --> T2["step_progress<br/>steps 1–30 private"]
    DB --> T3["certificates<br/>minted via SECURITY DEFINER RPC"]
    VER -->|verify_certificate_by_id| T3
```

### Verified Security Controls
- **Live RLS Audit:** Anonymous probes against `profiles`, `step_progress`, `certificates`, `master_certificates`, and `certificate_verifications` all return **`HTTP 401 BLOCKED`**. Authenticated policies use `TO authenticated` + `(select auth.uid())` — Student A can never view or edit Student B's data.
- **Server-Validated Certificate Minting ([`supabase/security_rls.sql`](./supabase/security_rls.sql)):** Zero direct client `INSERT` into `certificates`; `public.issue_master_certificate(...)` verifies `auth.uid()` and checks all `30/30` steps completed inside Postgres. Public `verify_certificate_by_id(p_cert_id)` returns non-PII fields by exact ID only (no emails, no `user_id`, no listing).
- **PKCE + `HashRouter` Safe:** `detectSessionInUrl: false` with a singleton boot handler (`handleAuthCallbackOnBoot`) exchanges `?code=...` once and strips auth query params without breaking `/#/...` routes.
- **Persistent Auto-Save Sessions:** `persistSession: true` + `autoRefreshToken: true` keep learners logged in continuously until they choose **Sign out** or **Sign out all devices** (`scope: 'global'`), with zero raw JWTs in `document.cookie` or custom `localStorage` keys.
- **OWASP Input & Supply-Chain Hardening:** `sanitize.js` guards learner names, postmortems, URLs, and Packet Tracer JSON imports (rejects `__proto__`/`constructor`/`prototype` keys); `index.html` enforces static CSP; **`npm audit --audit-level=high` reports `0 vulnerabilities`**.
- **Zero Hardcoded Names or Secrets:** Only public publishable keys (`sb_publishable_...`) are passed to Vite via GitHub Actions Variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).

---

## 💻 Quick Start (Local)

```bash
# 1. Clone the repository
git clone https://github.com/ayushkp930/opennet-academy.git
cd opennet-academy

# 2. Install pinned dependencies
npm install

# 3. Configure Supabase public client keys (never use service_role!)
cp .env.example .env
# Edit .env with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

# 4. Run dev server
npm run dev

# 5. Build production bundle
npm run build
```

### Automated GitHub Pages Deployment
1. Run [`supabase/security_rls.sql`](./supabase/security_rls.sql) in your Supabase **SQL Editor**.
2. Set `Site URL` and `Redirect URLs` in **Supabase → Authentication → URL Configuration** (`https://<user>.github.io/opennet-academy/`, `http://localhost:5173/**`).
3. Set Actions Variables (via GitHub CLI):
   ```bash
   gh variable set VITE_SUPABASE_URL --body "https://YOUR_PROJECT_REF.supabase.co"
   gh variable set VITE_SUPABASE_ANON_KEY --body "sb_publishable_..."
   ```
4. Push to `main` — [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) builds and publishes automatically (`build_type: "workflow"`).
5. *(Optional)* To customize the dual **Magic Link + 6-digit OTP** email HTML, enable **Custom SMTP** in Supabase **Auth → Emails** and add both `{{ .ConfirmationURL }}` and `{{ .Token }}` to the *Magic link or OTP* and *Confirm sign up* templates.

---

## 📁 Project Structure

```text
opennet-academy/
├── .github/workflows/deploy.yml        # GitHub Pages CI/CD (injects Actions Variables)
├── docs/
│   ├── media/opennet-demo-1min.mp4     # 60s HD guided walkthrough video (1.2 MB)
│   └── screenshots/                    # Fresh Studio screenshots + inline demo GIF
├── public/favicon.svg                  # Brand mark
├── supabase/security_rls.sql           # Hardened Postgres RLS & SECURITY DEFINER RPCs
└── src/
    ├── lib/                            # supabase.js (PKCE) & auth.js (Magic Link + OTP)
    ├── services/                       # authService.js & syncService.js (guest merge)
    ├── components/
    │   ├── drills/                     # FaultInjectorBar, BlastRadiusSlider, BlindSymptomToggle,
    │   │                               # RollbackSideEffect, AttemptDiffViewer, FixFirstDrillPanel
    │   ├── simulations/                # VisualLab, PacketBuilderSandbox, SimShell (+ Edit Controls),
    │   │                               # OsiSim, TcpIpSim, PciDssSim, GdprSim, HipaaSim,
    │   │                               # Iso27001Sim, Soc2Sim, NistCsfSim, DpdpSim
    │   ├── PacketFlowAnimator.jsx      # Dual-lane Baseline vs Fault + 9 presets
    │   ├── SlideViewer.jsx             # Interactive lessons + terminal copy blocks
    │   ├── QuizEngine.jsx              # ≥80% gate with explanations
    │   ├── ChallengeCard.jsx           # Fix-First gated hands-on verifier
    │   ├── SubnetCalculator.jsx        # Live IPv4/CIDR breakdown widget
    │   ├── CheatSheetDrawer.jsx        # Slide-over CLI & filter reference
    │   └── CertificateCard.jsx         # High-res PNG/PDF export + QR code
    ├── data/
    │   ├── drills/faultPresets.js      # 7 lazy-loaded real-world outage drills
    │   ├── tracerTopologies.js         # 4 starter Packet Tracer topologies
    │   └── steps/step01.js..step30.js  # 30 lazy-loaded curriculum modules
    ├── pages/                          # LoginPage, HomePage, LearnPage, PacketTracerPage,
    │                                   # StepPage, VerifyPage, AccountPage
    └── utils/                          # tracerEngine.js, sanitize.js, progress.js,
                                        # streak.js, subnet.js, crypto.js, storage.js
```

---

## 📄 License

This project is licensed under the **[MIT License](./LICENSE)** — free to use, learn from, modify, and share.

---

<div align="center">

### Built by [**@ayushkp930**](https://github.com/ayushkp930) · OpenNet Academy

**Explore the live studio → [ayushkp930.github.io/opennet-academy](https://ayushkp930.github.io/opennet-academy/)**

If you find this project helpful for mastering networking or evaluating full-stack security engineering work, consider giving the repo a ⭐!

</div>
