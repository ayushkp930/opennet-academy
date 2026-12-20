export default {
  number: 17,
  slug: 'step17',
  title: 'Network Automation (Netmiko, Ansible, GitOps)',
  preset: 'tcp-handshake',
  hasSubnetCalc: false,
  objectives: [
    'Select wisely between Paramiko, Netmiko, NAPALM, and Ansible for multi-vendor fleet automation.',
    'Adopt model-driven configuration via NETCONF, RESTCONF, gNMI, and YANG schemas instead of fragile screen scraping.',
    'Build safe GitOps CI/CD network pipelines featuring simulation, dry-run diffs, canary rollout, and automatic rollback.',
  ],
  slides: [
    {
      id: 's17-1',
      title: 'CLI Automation: Paramiko vs Netmiko',
      summary: 'Netmiko wraps raw Paramiko SSH sessions with vendor-aware prompt detection, paging control, and TextFSM parsing for reliable CLI automation.',
      points: [
        'Raw Paramiko pitfalls: built for generic Linux SSH, raw invoke_shell() scripts break on --More-- pagination, variable prompts, privilege escalation, and arbitrary sleep() timing races.',
        'Netmiko advantages: supports dozens of NOS drivers (cisco_ios, arista_eos, juniper_junos, nokia_sros) that automatically disable paging, detect prompts, and manage config mode transitions.',
        'Structured output parsing: passing use_textfsm=True converts unstructured ASCII tables into clean Python lists of dictionaries via NTC Templates or Genie.',
        'When to graduate: Netmiko excels for quick operational checks and brownfield legacy devices; greenfield fabrics should prefer API-driven tools.',
      ],
      preset: 'tcp-handshake',
      code: {
        label: 'Structured Interface Read with Netmiko',
        language: 'python',
        snippet: `from netmiko import ConnectHandler

device = {"device_type": "arista_eos", "host": "10.0.0.11",
          "username": "netops", "use_keys": True}
with ConnectHandler(**device) as conn:
    intfs = conn.send_command("show ip interface brief", use_textfsm=True)
print(intfs[0]["interface"], intfs[0]["ip_address"], intfs[0]["status"])`,
        output: 'Ethernet1 10.255.0.2 up',
      },
    },
    {
      id: 's17-2',
      title: 'Idempotency & Safe Diffs with NAPALM',
      summary: 'NAPALM provides a unified multi-vendor Python API supporting candidate configs, explicit diffs, idempotent merges/replaces, and rollback.',
      points: [
        'Unified getters: get_facts(), get_interfaces(), and get_bgp_neighbors() return normalized dictionaries across Arista, Cisco, Juniper, and Nokia devices.',
        'Idempotent changes: applying the same intended config twice produces an empty diff and leaves device state unchanged—preventing duplicate ACL lines or config drift.',
        'Candidate -> Diff -> Commit: load_replace_candidate() stages changes separately, compare_config() outputs exact +/- lines, and commit_config() activates only after review.',
        'Built-in safety net: rollback() reverts the last committed config cleanly if a health check fails after push.',
      ],
      code: {
        label: 'Safe Candidate-Diff-Commit Flow (NAPALM)',
        language: 'python',
        snippet: `driver.load_merge_candidate(filename="bgp_peers.cfg")
diff = driver.compare_config()
if diff:
    print(diff)
    driver.commit_config()
else:
    driver.discard_config()`,
        output: '+ router bgp 65101\n+   neighbor 10.255.0.1 remote-as 65100',
      },
    },
    {
      id: 's17-3',
      title: 'Declarative Fleet Automation with Ansible',
      summary: 'Ansible manages multi-vendor fleets agentlessly using YAML playbooks, resource modules, Jinja2 templates, encrypted vaults, and check-mode dry runs.',
      points: [
        'Agentless network plugins: unlike Linux targets, network appliances rarely run arbitrary remote Python—Ansible executes modules locally over persistent network_cli, httpapi, or netconf connections.',
        'Resource modules: vendor collections (e.g., arista.eos.eos_interfaces, cisco.nxos.nxos_vlans) model intent declaratively with state values like merged, replaced, or overridden.',
        'Dry-run previews: ansible-playbook --check --diff computes what would change against live running config without pushing a single command.',
        'Secrets hygiene: store API tokens and SSH credentials inside ansible-vault or an external secret manager (HashiCorp Vault), never plaintext in Git.',
      ],
      code: {
        label: 'Declarative VLAN Resource Playbook (YAML)',
        language: 'yaml',
        snippet: `- name: Enforce leaf VLAN intent
  hosts: leaf_switches
  gather_facts: false
  tasks:
    - name: Merge VLAN 240
      arista.eos.eos_vlans:
        config:
          - vlan_id: 240
            name: ai_storage
        state: merged`,
        output: 'Run: ansible-playbook site.yml --check --diff',
      },
    },
    {
      id: 's17-4',
      title: 'Model-Driven APIs: NETCONF, RESTCONF & YANG',
      summary: 'YANG defines strict machine-readable schemas served over NETCONF (XML/SSH 830) and RESTCONF (JSON/HTTPS 443), ending brittle regex screen scraping.',
      points: [
        'YANG schemas (RFC 7950): describe config and operational state as typed trees (container, list, leaf, typedef); OpenConfig supplies vendor-neutral models across NOSes.',
        'NETCONF (RFC 6241, TCP 830, XML over SSH): exposes distinct candidate, running, and startup datastores, locking, atomic multi-device edits, and confirmed commit auto-rollback.',
        'RESTCONF (RFC 8040, HTTPS 443, JSON/XML): maps YANG subtrees to HTTP verbs (GET, PATCH, PUT, DELETE) for lightweight integration with web apps and CI scripts.',
        'Streaming telemetry (gNMI): uses gRPC/HTTP/2 (commonly TCP 9339 or 57400) to push sub-second counter updates instead of slow 5-minute SNMP polling.',
      ],
      code: {
        label: 'RESTCONF OpenConfig Interface Query',
        language: 'bash',
        snippet: `curl -s -u netops:$TOKEN -H "Accept: application/yang-data+json" \\
  https://leaf-01.lab/restconf/data/openconfig-interfaces:interfaces/interface=Ethernet1/state`,
        output: `{
  "openconfig-interfaces:state": {
    "name": "Ethernet1", "mtu": 9100, "oper-status": "UP"
  }
}`,
      },
      callout: {
        tone: 'tip',
        title: 'Confirmed Commit Saves Flights',
        text: 'NETCONF confirmed commit activates changes with a countdown timer (e.g., 300s). If a bad ACL or route drops your management session, the device auto-rolls back automatically.',
      },
    },
    {
      id: 's17-5',
      title: 'GitOps for Networks & CI Validation',
      summary: 'Treat Git plus a Source of Truth as the only authority for device intent, validating every PR in simulation before running canary rollouts and post-change assertions.',
      points: [
        'Source of Truth (SoT): tools like NetBox or Nautobot hold authoritative IPs, VLANs, ASNs, and cabling; Jinja2 renders device configs directly from SoT + Git variables.',
        'Pre-merge digital twin: CI runs YAML/YANG linting, Containerlab virtual topologies, and Batfish static analysis to catch BGP loops, missing routes, or shadowed ACLs before touching production.',
        'Canary rollout waves: merge deploys first to a canary leaf, then one rack, then the full fabric using automated dry-run diffs before each commit.',
        'Post-change verification & drift: pytest/Suzieq/Nornir verify zero BGP drops or packet loss after push; periodic drift checks alert whenever manual SSH edits diverge from Git.',
      ],
      code: {
        label: 'Network GitOps Pipeline Stages (YAML)',
        language: 'yaml',
        snippet: `stages:
  - lint_and_schema      # yamllint + YANG validation
  - digital_twin_verify  # Containerlab + Batfish assertions
  - dry_run_diff         # NAPALM / Ansible --check --diff
  - canary_deploy        # leaf-01 -> confirmed commit (300s)
  - post_assert          # BGP Established & loss == 0 -> confirm!`,
        output: 'Any failed assertion skips final <commit/> so the switch reverts cleanly to running-config.',
      },
      callout: {
        tone: 'warning',
        title: 'Hotfixes Create Silent Drift',
        text: 'If engineers SSH directly to fix an incident and forget to backport the change to Git, the next automated pipeline run will overwrite the fix and trigger a second outage.',
      },
    },
  ],
  quiz: [
    {
      id: 'q17-1',
      question: 'Why is Netmiko generally preferred over raw Paramiko for automating network switch CLIs?',
      options: [
        'Paramiko cannot connect over TCP port 22.',
        'Netmiko compiles CLI commands into eBPF XDP bytecode.',
        'Netmiko adds vendor-specific prompt handling, paging suppression, config-mode helpers, and optional TextFSM parsing.',
        'Netmiko eliminates SSH authentication completely.',
      ],
      correctIndex: 2,
      explanation: 'Netmiko builds directly on Paramiko to handle quirks like --More-- paging, privilege prompts, and multi-vendor config modes safely.',
    },
    {
      id: 'q17-2',
      question: 'What does idempotency guarantee when running a network automation playbook?',
      options: [
        'Running the same desired-state playbook repeatedly leaves the device in the exact same state with no extra changes after the first run.',
        'Every command runs in under 1 millisecond.',
        'Failed SSH sessions automatically retry forever.',
        'Credentials are stored unencrypted in memory.',
      ],
      correctIndex: 0,
      explanation: 'An idempotent operation converges to the desired state once; re-running it produces an empty diff rather than duplicating rules or flapping ports.',
    },
    {
      id: 'q17-3',
      question: 'Which default ports and payload encodings distinguish NETCONF from RESTCONF?',
      options: [
        'NETCONF uses HTTP/80 CSV; RESTCONF uses Telnet/23 YAML.',
        'NETCONF uses UDP/161 ASN.1; RESTCONF uses TCP/22 XML.',
        'Both exclusively use gRPC over TCP/9339 with Protobuf.',
        'NETCONF uses SSH TCP/830 with XML; RESTCONF uses HTTPS TCP/443 with JSON or XML.',
      ],
      correctIndex: 3,
      explanation: 'RFC 6241 defines NETCONF over SSH port 830 with XML encoding, whereas RFC 8040 maps RESTCONF onto HTTPS port 443 supporting JSON or XML.',
    },
    {
      id: 'q17-4',
      question: 'Why is NETCONF confirmed commit valuable when editing remote core routers?',
      options: [
        'It doubles BGP convergence speed globally.',
        'It automatically rolls back the candidate change if a final confirmation is not sent before the timer expires, protecting against accidental lockout.',
        'It permanently deletes the startup configuration to save flash.',
        'It bypasses YANG schema validation during emergencies.',
      ],
      correctIndex: 1,
      explanation: 'If a change breaks management access or fails post-check assertions so no confirming <commit/> arrives, the router reverts automatically.',
    },
    {
      id: 'q17-5',
      question: 'What role does YANG serve inside model-driven network automation?',
      options: [
        'It replaces Ethernet framing inside data centers.',
        'It acts as an SSH bastion jump server.',
        'It is the schema language defining strict hierarchical types and constraints for device configuration and operational state.',
        'It compresses pcap files in tcpdump ring buffers.',
      ],
      correctIndex: 2,
      explanation: 'YANG (RFC 7950) models configuration and telemetry trees consumed by NETCONF, RESTCONF, and gNMI—ending brittle CLI text parsing.',
    },
    {
      id: 'q17-6',
      question: 'Why do mature network GitOps pipelines run Batfish and Containerlab in CI before merging a Pull Request?',
      options: [
        'To detect routing loops, shadowed ACLs, and unintended reachability regressions in simulation before touching live hardware.',
        'To replace physical optics in Spine-Leaf fabrics.',
        'To mine TLS session tickets for faster handshakes.',
        'To generate random IPv4 addresses for production servers.',
      ],
      correctIndex: 0,
      explanation: 'Running static config analysis (Batfish) and containerized virtual topologies (Containerlab) catches logic bugs safely prior to production rollout.',
    },
  ],
  challenge: {
    id: 'ch17',
    title: 'Review a Model-Driven GitOps Change',
    scenario: 'A GitOps pipeline deploys VLAN 240 via NETCONF to leaf-01 using a confirmed commit, but the post-change check detects a BGP flap and intentionally withholding the final commit message. Answer the three operational questions.',
    artifactLabel: 'PR #418 CI/CD Pipeline Log',
    artifact: `PR #418: Add VLAN 240 to leaf-01..leaf-08 (NetBox -> Jinja2 -> CI)
Pipeline Log:
  [1] yamllint & YANG validation (openconfig-vlan): PASS
  [2] Containerlab + Batfish pre-check: PASS (0 loops, 0 shadowed ACLs)
  [3] Transport: NETCONF over SSH (default port) to candidate datastore
  [4] Commit mode: confirmed commit (timeout=300s)
  [5] Post-check on leaf-01: BGP session dropped -> final <commit/> withheld`,
    hint: 'Recall NETCONF default SSH port, name the datastore where staged edits live before activation, and state what happens automatically after the 300s timer expires.',
    fields: [
      {
        id: 'f1',
        label: 'Default TCP port used by NETCONF over SSH',
        placeholder: 'e.g., 830',
        match: ['830'],
      },
      {
        id: 'f2',
        label: 'Datastore holding staged edits prior to commit (candidate or running)',
        placeholder: 'e.g., candidate',
        match: ['candidate', 'candidate datastore'],
      },
      {
        id: 'f3',
        label: 'Automatic recovery action when 300s passes without a final <commit/>',
        placeholder: 'e.g., rollback',
        match: ['rollback', 'auto-rollback', 'automatic rollback', 'revert', 'reverts'],
      },
    ],
  },
};
