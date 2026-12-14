// Single source of truth for the page content. Rendered to static HTML at
// build time (see src/build/render.ts) so the site is fully readable without JS.
//
// `part` fields reference part ids in src/jet/parts.ts: the 3D jet highlights
// those parts when the item is the one being read.

export interface Link {
  href: string;
  label: string;
}

export interface Role {
  start: string;
  end: string;
  title: string;
  org: string;
  place: string;
  part: string[];
  bullets: string[];
  stack: string[];
}

export interface DiagramNode {
  id: string;
  x: number;
  y: number;
  w: number;
  label: string;
  sub?: string;
  accent?: boolean;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
}

export interface Diagram {
  w: number;
  h: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  caption: string;
}

export interface Project {
  id: string;
  title: string;
  summary: string;
  part: string[];
  stack: string[];
  link: Link;
  problem: string;
  approach: string[];
  outcome: string;
  diagram: Diagram;
}

export interface Degree {
  when: string;
  school: string;
  degree: string;
  gpa: string;
  part: string[];
}

export interface SkillGroup {
  name: string;
  items: string[];
}

export const person = {
  name: 'Bailey Masters',
  role: 'Software Developer',
  location: 'Charleston, SC',
  email: 'bailey.masters13@gmail.com',
  url: 'https://btm12.com/',
  resume: 'resume.pdf',
  github: 'https://github.com/baileym12',
  linkedin: 'https://www.linkedin.com/in/baileym12/',
  clearance: 'Secret',
  description:
    'Bailey Masters is a software developer at NIWC Atlantic and an M.S. Computer Science student at Georgia Tech, working on secure software, computing systems, and cybersecurity.',
};

export const hero = {
  headline: 'Secure software, engineered to spec.',
  sub:
    "I'm a software developer at Naval Information Warfare Center Atlantic and an M.S. Computer Science student at Georgia Tech. I build software that has to be correct: embedded protocol stacks, detection tooling, and LLM-driven code modernization.",
  facts: [
    { k: 'Current', v: 'Software Developer', s: 'NIWC Atlantic' },
    { k: 'Study', v: 'M.S. Computer Science', s: 'Georgia Tech · 4.0' },
    { k: 'Degree', v: 'B.S. Computer Science', s: 'Clemson Honors · 4.0' },
    { k: 'Clearance', v: 'Secret', s: 'Active' },
  ],
};

export const about = {
  part: ['canopy', 'seat'],
  lead: 'I work where correctness matters: software that is secure by design, documented, and built to hold up under review.',
  body: [
    'I graduated with honors from Clemson University with a B.S. in Computer Science and a minor in Cybersecurity, and I am now pursuing an M.S. at Georgia Tech specializing in Computing Systems.',
    'My background covers the full secure-software lifecycle, from requirements and documentation to implementation and assurance. Along the way I have worked on embedded automotive security, detection engineering, and LLM-based legacy code migration.',
  ],
};

export const roles: Role[] = [
  {
    start: 'Jun 2026',
    end: 'Present',
    title: 'Software Developer',
    org: 'Naval Information Warfare Center Atlantic',
    place: 'Charleston, SC',
    part: ['engineL', 'engineR'],
    bullets: [
      'Develop and sustain software across the full lifecycle, applying software assurance and secure coding practices.',
      'Author and review technical documentation, including requirements, configuration management, and engineering support plans.',
      'Work as a core member of an engineering team delivering projects end to end with internal and external stakeholders.',
    ],
    stack: ['Software assurance', 'Secure coding', 'Technical documentation'],
  },
  {
    start: 'Aug 2025',
    end: 'Dec 2025',
    title: 'Automotive Security Research Assistant',
    org: 'TigerSec Laboratory, Clemson University',
    place: 'Clemson, SC',
    part: ['intakeL', 'intakeR'],
    bullets: [
      'Wrote a C implementation of the SOME/IP automotive protocol for the Zonal Architecture Testbed, adapted from the Python someipy library for embedded targets.',
      'Modified, reviewed, and validated embedded C for automotive communication protocols to keep ECU behavior reliable.',
      'Helped build a React dashboard that streams ZAT network traffic and test results over REST in real time.',
    ],
    stack: ['C', 'SOME/IP', 'ECUs', 'React', 'REST'],
  },
  {
    start: 'Aug 2025',
    end: 'Dec 2025',
    title: 'Software Engineering Capstone Intern',
    org: 'Michelin',
    place: 'Greenville, SC',
    part: ['nozzleL', 'nozzleR'],
    bullets: [
      'Built a COBOL-to-Java migration pipeline driven by multiple LLM agents, and benchmarked it against AWS Transform on cost, accuracy, and automation.',
      'Aligned the tooling with Michelin engineers on real automotive codebases, presenting results at weekly reviews.',
      'Implemented React pages wired to a FastAPI backend for real-time interaction with the agents.',
    ],
    stack: ['LLM agents', 'FastAPI', 'React', 'AWS'],
  },
  {
    start: 'Jun 2025',
    end: 'Aug 2025',
    title: 'Cybersecurity Intern',
    org: 'Pharmaceutical Associates Inc.',
    place: 'Greenville, SC',
    part: ['aftFuselage'],
    bullets: [
      'Monitored SIEM alerts, documented incident response procedures, and kept the IT asset inventory audit-ready.',
      'Wrote security policies and procedures mapped to NIST CSF and SP 800-53.',
      'Handled patch management, vulnerability remediation, and automated backups.',
    ],
    stack: ['SIEM', 'NIST CSF', 'SP 800-53', 'Incident response'],
  },
  {
    start: 'Jan 2025',
    end: 'Aug 2025',
    title: 'Software Development Teaching Assistant',
    org: 'Clemson University',
    place: 'Clemson, SC',
    part: ['radome'],
    bullets: [
      'Supported 100+ students in weekly office hours on Java, debugging, and tooling.',
      'Evaluated 30+ team Java projects on SOLID design, JUnit coverage, and Git workflow.',
      'Gave design-pattern feedback that increased code reuse in later projects.',
    ],
    stack: ['Java', 'JUnit', 'Git', 'Mentorship'],
  },
];

export const projects: Project[] = [
  {
    id: 'threat-detection-lab',
    title: 'Threat Detection Lab',
    summary:
      'A self-contained SOC: Wazuh SIEM, Suricata IDS, and Sysmon telemetry, attacked from Kali and tuned until the detections were worth trusting.',
    part: ['payload0'],
    stack: ['Wazuh', 'Suricata', 'Sysmon', 'Kali Linux', 'MITRE ATT&CK'],
    link: { href: 'https://github.com/baileym12/threat-detection-lab', label: 'Source on GitHub' },
    problem:
      'Detection rules are easy to write and hard to trust. I wanted an isolated environment where I could run real attack techniques and see exactly what host and network telemetry caught them.',
    approach: [
      'Built an isolated VirtualBox network with a Windows 10 endpoint, a Kali attacker, a Wazuh server, and a Suricata sensor in promiscuous mode.',
      'Forwarded Sysmon process, registry, and network events through the Wazuh agent, and fed Suricata network alerts into the same SIEM for correlation.',
      'Ran Nmap scans, brute force, PowerShell abuse, credential dumping, C2 emulation, and Atomic Red Team cases, then wrote and tuned custom Suricata and Wazuh rules.',
    ],
    outcome:
      'Correlated host and network detections mapped to MITRE ATT&CK, with false positives tuned down and a coverage map showing which techniques were detected.',
    diagram: {
      w: 560,
      h: 230,
      caption: 'Fig. 1: Lab topology, isolated internal network',
      nodes: [
        { id: 'kali', x: 20, y: 30, w: 130, label: 'Kali VM', sub: 'Attacker' },
        { id: 'win', x: 20, y: 150, w: 130, label: 'Windows 10', sub: 'Sysmon + agent' },
        { id: 'sur', x: 215, y: 30, w: 130, label: 'Suricata', sub: 'NIDS · promisc' },
        { id: 'waz', x: 410, y: 80, w: 130, label: 'Wazuh', sub: 'SIEM + rules', accent: true },
        { id: 'att', x: 410, y: 170, w: 130, label: 'ATT&CK map', sub: 'Coverage' },
      ],
      edges: [
        { from: 'kali', to: 'win', label: 'attacks' },
        { from: 'kali', to: 'sur', label: 'observed', dashed: true },
        { from: 'sur', to: 'waz', label: 'alerts' },
        { from: 'win', to: 'waz', label: 'events' },
        { from: 'waz', to: 'att', dashed: true },
      ],
    },
  },
  {
    id: 'corporate-attack-lab',
    title: 'Corporate Attack Lab',
    summary:
      'An enterprise capture-the-flag built as a four-hop intrusion chain across simulated pharma, shipping, hospital, and airport systems, each paired with remediation.',
    part: ['payload1'],
    stack: ['Penetration testing', 'Reverse engineering', 'Linux', 'Web exploitation'],
    link: { href: 'https://github.com/baileym12/corporate-attack-lab', label: 'Source on GitHub' },
    problem:
      'Most CTFs teach isolated tricks. Real intrusions chain small mistakes together, so I built an environment where each foothold only exists because of the previous one.',
    approach: [
      'Designed four hosts, each with a realistic flaw: credentials hardcoded in client-side JavaScript, an FTP server holding a binary with embedded SSH credentials, backups encrypted with a dictionary password, and an unrestricted file upload.',
      'Exploited the full chain end to end: web recon, binary reverse engineering, offline cracking, and upload-to-RCE.',
      'Wrote a security analysis for every stage: severity, business impact, and concrete secure-development and infrastructure fixes.',
    ],
    outcome:
      'A reproducible, documented attack chain that doubles as a remediation guide: secrets management, FTP deprecation, key-based SSH, strong backup encryption, and upload validation.',
    diagram: {
      w: 560,
      h: 230,
      caption: 'Fig. 2: Intrusion chain and pivot credentials',
      nodes: [
        { id: 'a', x: 8, y: 30, w: 104, label: 'Pharma web', sub: 'JS creds' },
        { id: 'b', x: 152, y: 30, w: 104, label: 'Shipping', sub: 'FTP + binary' },
        { id: 'c', x: 296, y: 30, w: 104, label: 'Hospital', sub: 'Weak backup' },
        { id: 'd', x: 440, y: 30, w: 112, label: 'Airport', sub: 'Upload → RCE', accent: true },
        { id: 'r', x: 215, y: 160, w: 130, label: 'Remediation', sub: 'Per-stage controls' },
      ],
      edges: [
        { from: 'a', to: 'b', label: 'FTP' },
        { from: 'b', to: 'c', label: 'SSH' },
        { from: 'c', to: 'd', label: 'creds' },
        { from: 'r', to: 'a', dashed: true },
        { from: 'r', to: 'd', dashed: true },
      ],
    },
  },
  {
    id: 'python-credential-manager',
    title: 'Python Credential Manager',
    summary:
      'A CLI vault for API keys and tokens with Fernet encryption, rotation policies, per-environment segmentation, and an audit log of every operation.',
    part: ['payload2'],
    stack: ['Python', 'Cryptography', 'CLI'],
    link: { href: 'https://github.com/baileym12/python-credential-manager', label: 'Source on GitHub' },
    problem:
      'Secrets end up in .env files and shell history, with no record of who changed what or when they were last rotated.',
    approach: [
      'Encrypted every secret at rest with Fernet (AES-128-CBC with HMAC) under a master key that can itself be rotated.',
      'Added typed secrets (api_key, token, password) scoped to environments such as dev and prod, with filtering and search.',
      'Enforced rotation policies that warn on read when a secret is overdue, and logged every action to an append-only audit trail.',
    ],
    outcome:
      'A small, dependable tool that makes the secure path the easy one: store, get, rotate, and audit from a single command.',
    diagram: {
      w: 560,
      h: 230,
      caption: 'Fig. 3: Data path for a stored secret',
      nodes: [
        { id: 'cli', x: 20, y: 90, w: 110, label: 'CLI', sub: 'store / get / rotate' },
        { id: 'core', x: 175, y: 90, w: 120, label: 'Vault core', sub: 'policy checks', accent: true },
        { id: 'f', x: 340, y: 30, w: 100, label: 'Fernet', sub: 'master key' },
        { id: 's', x: 440, y: 150, w: 100, label: 'Store', sub: 'ciphertext' },
        { id: 'log', x: 175, y: 170, w: 120, label: 'Audit log', sub: 'append-only' },
      ],
      edges: [
        { from: 'cli', to: 'core' },
        { from: 'core', to: 'f', label: 'encrypt' },
        { from: 'f', to: 's' },
        { from: 'core', to: 'log', dashed: true },
      ],
    },
  },
  {
    id: 'cobol-java-migration',
    title: 'COBOL-to-Java Migration',
    summary:
      'Built with Michelin: LLM-assisted modernization tooling that translates legacy COBOL to Java and benchmarks the results against AWS Transform.',
    part: ['payload3'],
    stack: ['LLM agents', 'FastAPI', 'React', 'AWS'],
    link: { href: 'https://www.linkedin.com/in/baileym12/', label: 'Details on LinkedIn' },
    problem:
      'Legacy COBOL is expensive to maintain and risky to rewrite by hand. The question was whether LLM agents could produce Java that is correct enough to trust, and how that compares with AWS Transform.',
    approach: [
      'Split the migration across multiple specialized LLM agents behind a FastAPI backend, rather than relying on a single prompt.',
      'Built React pages for submitting code, watching the agents work, and reviewing the generated Java in real time.',
      'Benchmarked the pipeline against AWS Transform on cost, accuracy, and how much of the process ran without manual intervention.',
    ],
    outcome:
      'A working migration pipeline and a comparative benchmark, presented to Michelin engineers through weekly reviews.',
    diagram: {
      w: 560,
      h: 230,
      caption: 'Fig. 4: Agent pipeline and benchmark',
      nodes: [
        { id: 'ui', x: 10, y: 90, w: 100, label: 'React UI', sub: 'submit · review' },
        { id: 'api', x: 145, y: 90, w: 110, label: 'FastAPI', sub: 'orchestration' },
        { id: 'ag', x: 290, y: 90, w: 120, label: 'LLM agents', sub: 'COBOL → Java', accent: true },
        { id: 'out', x: 445, y: 90, w: 105, label: 'Java', sub: 'output' },
        { id: 'aws', x: 290, y: 175, w: 120, label: 'AWS Transform', sub: 'baseline' },
      ],
      edges: [
        { from: 'ui', to: 'api', label: 'REST' },
        { from: 'api', to: 'ag' },
        { from: 'ag', to: 'out' },
        { from: 'aws', to: 'ag', label: 'benchmark', dashed: true },
      ],
    },
  },
];

export const education: Degree[] = [
  {
    when: 'Expected 2029',
    school: 'Georgia Institute of Technology',
    degree: 'M.S. Computer Science, specialization in Computing Systems',
    gpa: '4.0',
    part: ['wingL', 'wingR'],
  },
  {
    when: 'May 2026',
    school: 'Clemson University, Honors College',
    degree: 'B.S. Computer Science, minor in Cybersecurity',
    gpa: '4.0',
    part: ['tailL', 'tailR', 'stabL', 'stabR'],
  },
];

export const skills: SkillGroup[] = [
  { name: 'Languages', items: ['Python', 'C', 'C++', 'Java', 'Bash', 'SQL', 'PowerShell'] },
  {
    name: 'Development',
    items: ['FastAPI', 'Flask', 'Spring Boot', 'React', 'Tailwind', 'Node.js', 'Docker', 'Podman', 'Kubernetes', 'AWS'],
  },
  {
    name: 'Security',
    items: ['Splunk', 'Elastic Stack', 'Wireshark', 'Nmap', 'Burp Suite', 'Nessus', 'Metasploit', 'Snort', 'Scapy'],
  },
];
