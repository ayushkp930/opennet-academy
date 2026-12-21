export default {
  number: 30,
  slug: 'step30',
  title: 'Governance: SOC 2, NIST CSF, India DPDP & Capstone',
  preset: 'tls-mlkem',
  hasSubnetCalc: false,
  objectives: [
    'Distinguish SOC 2 Trust Services Criteria and Type I vs Type II evidence across network infrastructure.',
    'Map operational security controls to the six NIST CSF 2.0 functions (Govern, Identify, Protect, Detect, Respond, Recover).',
    'Apply India DPDP Act 2023 roles, Consent Manager, SDF duties, breach notice, and cross-framework mappings.',
  ],
  slides: [
    {
      id: 's30-1',
      title: 'SOC 2: Trust Services Criteria & Type I vs Type II',
      summary: 'SOC 2 independently attests how service organizations protect customer data across cloud, network, and operational controls.',
      points: [
        'Trust Services Criteria (TSC): Five AICPA categories — Security (Common Criteria, always mandatory), Availability, Processing Integrity, Confidentiality, and Privacy.',
        'Type I vs Type II: Type I evaluates whether controls are suitably designed at a single snapshot date; Type II verifies continuous operating effectiveness across an audit period (usually 3-12 months).',
        'Network evidence: Firewall rule reviews, TLS 1.3 cipher enforcement, MFA/VPN access logs, GitOps change-approval PRs, vulnerability remediation SLAs, and DR failover records.',
        'Shared responsibility: Inheriting a cloud vendor SOC 2 report covers physical cages and hypervisors, never your VPC security groups, IAM policies, or exposed services.',
      ],
      callout: {
        tone: 'info',
        title: 'Design Snapshot vs Operating Proof',
        text: 'Type I asks whether the right controls exist today. Type II asks whether logs, tickets, and configs prove those controls operated consistently without silent drift over the entire audit window.',
      },
    },
    {
      id: 's30-2',
      title: 'NIST CSF 2.0: Six Functions Across the Lifecycle',
      summary: 'NIST CSF 2.0 elevates governance into an overarching sixth function guiding technical risk decisions for organizations of every size.',
      points: [
        'Govern (GV): Added as the 6th core function in CSF 2.0 (2024); establishes risk appetite, policies, oversight, accountability, and supply-chain risk management (C-SCRM).',
        'Identify (ID) & Protect (PR): ID inventories hosts, subnets, certs, APIs, and data flows; PR enforces least-privilege IAM, Zero Trust segmentation, TLS/mTLS, backups, and patching.',
        'Detect (DE): Continuous telemetry across SNMPv3, gNMI, IPFIX/sFlow, and eBPF/Hubble surfaces anomalous connections, config drift, and compromise indicators early.',
        'Respond (RS) & Recover (RC): RS executes containment, forensic preservation, and breach reporting; RC validates clean rebuilds, immutable backup restoration, and post-incident hardening.',
      ],
      code: {
        label: 'NIST CSF 2.0 functions mapped to OpenNet controls',
        language: 'text',
        snippet: `GV  Govern    -> Security policies, GitOps change gates, vendor risk reviews
ID  Identify  -> Asset/IPAM inventory, X.509 cert map, data classification
PR  Protect   -> Micro-segmentation, 802.1X, mTLS, hybrid PQC, WAF/XDP
DE  Detect    -> gNMI ON_CHANGE, IPFIX/sFlow, eBPF/Hubble logs, IDS
RS  Respond   -> Playbooks, pcap capture, revocation, regulator breach notice
RC  Recover   -> Immutable backups, DR failover tests, lessons learned`,
      },
    },
    {
      id: 's30-3',
      title: 'India DPDP Act 2023: Roles, Consent & Rights',
      summary: 'India’s Digital Personal Data Protection Act, 2023 establishes a consent-centric lifecycle for processing digital personal data.',
      points: [
        'Statutory roles: Data Principal (individual), Data Fiduciary (determines purpose/means), Data Processor (acts under contract for a Fiduciary), and Consent Manager (registered interoperable platform to give, manage, review, and withdraw consent).',
        'Consent standard: Must be free, specific, informed, unconditional, and unambiguous with an itemized notice (English or Eighth Schedule languages), withdrawable as easily as given — unless covered by statutory Certain Legitimate Uses.',
        'Data Principal rights: Right to access processing summaries, correction/updating and erasure (once purpose is fulfilled unless law requires retention), grievance redressal, and nomination of another person.',
        'Significant Data Fiduciary (SDF): Designated by the Central Government based on volume, sensitivity, and risk; must appoint an India-based DPO, engage an independent data auditor, and conduct DPIAs.',
      ],
      callout: {
        tone: 'warning',
        title: 'Children’s Data & Purpose Limitation',
        text: 'Processing personal data of children (under 18) or persons with disabilities requires verifiable parental/lawful guardian consent. Tracking, behavioral monitoring, or targeted advertising aimed at children is prohibited.',
      },
    },
    {
      id: 's30-4',
      title: 'India DPDP Act 2023: Breaches, Cross-Border & Penalties',
      summary: 'Strong technical safeguards, dual breach notification, and high civil penalties tie network engineering directly to statutory accountability.',
      points: [
        'Reasonable security safeguards: Data Fiduciaries must maintain encryption, access control, segmentation, logging, and recovery measures to prevent breaches — and remain liable for processor contracts and failures.',
        'Breach notification: Following any personal data breach, the Data Fiduciary must notify BOTH the Data Protection Board of India (DPBI) AND each affected Data Principal as prescribed.',
        'Cross-border transfers: Operates on a negative-list basis — transfers outside India are permitted except to countries or territories specifically restricted by Central Government notification (sectoral rules like RBI localization still apply).',
        'Penalty ceiling: Civil monetary penalties reach up to INR 250 crore for failing to maintain reasonable security safeguards to prevent a breach, and up to INR 200 crore for failing to notify breaches or honor children’s-data duties.',
      ],
      code: {
        label: 'DPDP Act 2023 operational breach & compliance lifecycle',
        language: 'text',
        snippet: `1. Prevent : Encrypt in transit/rest, least privilege, segment, log access
2. Detect  : eBPF/SIEM alerts flag unauthorized egress or data access
3. Contain : Isolate compromised hosts, revoke tokens, preserve evidence
4. Notify  : Inform DPBI + each affected Data Principal per prescribed rules
5. Retain  : Erase personal data when purpose is served & consent withdrawn`,
      },
    },
    {
      id: 's30-5',
      title: 'Cross-Framework Mapping: OSI to Global Standards',
      summary: 'One disciplined technical control baseline satisfies multiple legal, contractual, and audit frameworks simultaneously.',
      points: [
        'Unified encryption control: TLS 1.3 (and hybrid PQC) protects L4-L7 transit across SOC 2 Confidentiality, NIST CSF PR, PCI-DSS (Req 4), GDPR (Art. 32), HIPAA Transmission Security, ISO 27001 Annex A, and DPDP safeguards.',
        'Segmentation & identity: VLAN/VRF/Zero Trust isolation narrows PCI-DSS cardholder data environments (CDE), limits HIPAA ePHI blast radius, and enforces least privilege under ISO 27001.',
        'Regime distinctions: GDPR imposes a 72-hour supervisory authority breach deadline and DPIA/lawful-basis rules; PCI-DSS mandates CDE scoping and scanning; HIPAA governs ePHI with BAAs; ISO 27001 certifies a full ISMS.',
        'Continuous assurance: Automated telemetry (gNMI, IPFIX, eBPF), GitOps history, and immutable audit logs convert compliance from annual fire drills into repeatable engineering evidence.',
      ],
      callout: {
        tone: 'tip',
        title: 'Architect Once, Evidence Everywhere',
        text: 'Design networks around durable OSI/TCP-IP security invariants — segmentation, strong crypto, verified identity, unsampled security logging, and tested recovery — then map frameworks as views over that single foundation.',
      },
    },
  ],
  quiz: [
    {
      id: 'q30-1',
      question: 'How does a SOC 2 Type II report differ from a SOC 2 Type I report?',
      options: [
        'Type II evaluates operating effectiveness over a multi-month period, whereas Type I checks control design at a single point in time',
        'Type I audits encryption keys while Type II audits physical cabling only',
        'Type II replaces ISO 27001 certification automatically',
        'Type I is mandatory only for healthcare organizations',
      ],
      correctIndex: 0,
      explanation: 'Type I attests that controls are appropriately designed on a given date; Type II verifies they operated consistently throughout an audit window (commonly 3-12 months).',
    },
    {
      id: 'q30-2',
      question: 'Which SOC 2 Trust Services Criterion serves as the mandatory Common Criteria baseline in every SOC 2 audit?',
      options: [
        'Processing Integrity',
        'Privacy',
        'Security',
        'Availability',
      ],
      correctIndex: 2,
      explanation: 'Security (Common Criteria) is mandatory for every SOC 2 report; Availability, Processing Integrity, Confidentiality, and Privacy are scoped as needed.',
    },
    {
      id: 'q30-3',
      question: 'Which cross-cutting sixth function was introduced by NIST CSF 2.0 to anchor strategy, policies, and risk oversight?',
      options: [
        'Monitor',
        'Govern (GV)',
        'Prevent',
        'Certify',
      ],
      correctIndex: 1,
      explanation: 'NIST CSF 2.0 expanded the original five functions (Identify, Protect, Detect, Respond, Recover) by adding Govern (GV) as an overarching foundation.',
    },
    {
      id: 'q30-4',
      question: 'Under India’s DPDP Act 2023, what is the role of a Consent Manager?',
      options: [
        'A government tribunal that sets cross-border firewall tariffs',
        'A cloud vendor that manufactures hardware security modules',
        'A Data Processor exempt from all security safeguards',
        'A registered interoperable platform enabling Data Principals to give, manage, review, and withdraw consent',
      ],
      correctIndex: 3,
      explanation: 'A Consent Manager provides a transparent, interoperable single point of contact accountable to the Data Principal for managing consent permissions.',
    },
    {
      id: 'q30-5',
      question: 'Which additional obligations apply specifically to a Significant Data Fiduciary (SDF) under India’s DPDP Act 2023?',
      options: [
        'Publishing customer passwords publicly for transparency',
        'Appointing an India-based DPO, engaging an independent data auditor, and running DPIAs',
        'Eliminating consent notices for children under 18',
        'Storing all application source code inside a public DNS zone',
      ],
      correctIndex: 1,
      explanation: 'Notified SDFs must appoint a Data Protection Officer based in India, retain an independent data auditor, and perform periodic Data Protection Impact Assessments.',
    },
    {
      id: 'q30-6',
      question: 'Under India’s DPDP Act 2023, whom must a Data Fiduciary notify upon a personal data breach, and what is the maximum penalty for failing to maintain reasonable security safeguards?',
      options: [
        'Only the Data Processor; maximum penalty INR 10 crore',
        'Only local police; maximum penalty 10 years imprisonment',
        'Both the Data Protection Board of India and each affected Data Principal; up to INR 250 crore',
        'Only international DNS registrars; up to INR 50 crore',
      ],
      correctIndex: 2,
      explanation: 'The Act requires notifying both DPBI and affected Data Principals, with civil penalties up to INR 250 crore for inadequate reasonable security safeguards.',
    },
    {
      id: 'q30-7',
      question: 'How does India’s DPDP Act 2023 regulate cross-border personal data transfers?',
      options: [
        'It permits transfers outside India except to countries/territories specifically restricted by Central Government notification',
        'It bans every packet from leaving Indian fiber cables unconditionally',
        'It delegates transfer bans exclusively to individual BGP autonomous systems',
        'It allows transfers only over unencrypted SNMPv2c tunnels',
      ],
      correctIndex: 0,
      explanation: 'The Act uses a negative-list model allowing cross-border transfers except to government-restricted destinations, while preserving stricter sectoral rules.',
    },
    {
      id: 'q30-8',
      question: 'Which network architecture pairing most directly maps to PCI-DSS cardholder scoping, GDPR Art. 32 security, and ISO 27001 controls simultaneously?',
      options: [
        'Flat VLAN with Telnet management and wildcard CORS',
        'Shared SNMPv2c community strings with plaintext HTTP APIs',
        'Disabling TLS certificate validation behind legacy middleboxes',
        'Strict network segmentation (isolating sensitive zones) combined with strong TLS 1.3 encryption in transit',
      ],
      correctIndex: 3,
      explanation: 'Segmentation shrinks regulated scope and blast radius while strong TLS 1.3 encryption protects data confidentiality across PCI-DSS, GDPR, HIPAA, ISO 27001, and DPDP.',
    },
  ],
  challenge: {
    id: 'ch30',
    title: 'Final Governance & Architecture Capstone',
    scenario: 'Sign off OpenNet Academy’s production launch readiness checklist covering jumbo-frame transport math, flow telemetry, SOC 2 assurance, NIST CSF 2.0, and India DPDP Act 2023 obligations.',
    artifactLabel: 'opennet-final-capstone.log',
    artifact: `[1] Storage / Transit Layer (IPv4, 20 B IP + 20 B TCP headers)
    jumbo_mtu = 9000 bytes -> compute max IPv4 TCP MSS: <MSS>

[2] Telemetry Pipeline
    flow_export: IPFIX (RFC 7011) -> default collector port: <PORT>

[3] Assurance & Framework Governance
    soc2_window: 12-month operating effectiveness report -> <SOC2_TYPE>
    nist_csf_2_0: new cross-cutting 6th function added in 2024 -> <FUNC>

[4] India DPDP Act 2023 Readiness
    consent_platform: registered interoperable entity managing consent -> <ROLE>
    safeguard_penalty_cap: max INR crore penalty for lacking reasonable safeguards -> <CRORE>`,
    hint: 'MSS = 9000 - 40; IPFIX uses 4739; 12-month operating proof is Type II; CSF 2.0 added Govern; DPDP uses a Consent Manager and caps safeguard penalties at 250 crore.',
    fields: [
      {
        id: 'f1',
        label: '[Transport] Maximum IPv4 TCP MSS for jumbo MTU 9000 (20 B IP + 20 B TCP)',
        placeholder: 'e.g. 8960',
        match: ['8960', '8960 bytes', '8960b'],
      },
      {
        id: 'f2',
        label: '[Telemetry] Default IPFIX (RFC 7011) collector port',
        placeholder: 'e.g. 4739',
        match: ['4739', 'udp 4739', 'tcp 4739'],
      },
      {
        id: 'f3',
        label: '[SOC 2] Report type testing operating effectiveness over 12 months',
        placeholder: 'e.g. Type II',
        match: ['type ii', 'type 2', 'soc 2 type ii', 'soc 2 type 2', 'ii'],
      },
      {
        id: 'f4',
        label: '[NIST CSF 2.0] Cross-cutting 6th function added in CSF 2.0',
        placeholder: 'e.g. Govern',
        match: ['govern', 'gv'],
      },
      {
        id: 'f5',
        label: '[India DPDP] Registered platform letting Data Principals manage/withdraw consent',
        placeholder: 'e.g. Consent Manager',
        match: ['consent manager'],
      },
      {
        id: 'f6',
        label: '[India DPDP] Maximum penalty in INR crore for lacking reasonable security safeguards',
        placeholder: 'e.g. 250',
        match: ['250', '250 crore', 'inr 250 crore', '250 cr', 'inr 250 cr'],
      },
    ],
  },
};
