import type { Shape } from "@/lib/stage";

/**
 * All site copy lives here. Update this file when your profile changes;
 * the components only decide how it looks.
 */

export const profile = {
  name: "Rakshith Raj",
  role: "Platform and Software Engineer",
  location: "Canada",
  headline: "I keep platforms running, secure and automated.",
  greeting: "Hello, I’m Raj.",
  intro:
    "An engineer in Canada, working across platform and DevOps, site reliability, cloud, API security and full‑stack development.",
  email: "rakshithraj.gp@gmail.com",
  github: "https://github.com/rakshith4able",
  linkedin: "https://www.linkedin.com/in/rakshithrajgp/",
  siteUrl: "https://rakshithraj.com",
};

export const navItems = [
  { name: "Work", href: "#work" },
  { name: "Gateway", href: "#gateway" },
  { name: "Projects", href: "#projects" },
  { name: "Tools", href: "#tools" },
  { name: "Background", href: "#background" },
];

export type Job = {
  /** What the strands draw while the job is introduced on phones. */
  shape: Shape;
  company: string;
  via?: string;
  title: string;
  period: string;
  place: string;
  summary: string;
  /** `shape` is what the strands draw beside it, and `caption` explains it. */
  duties: { title: string; body: string; shape: Shape; caption: string }[];
};

export const jobs: Job[] = [
  {
    company: "BNP Paribas",
    via: "via eXalt Fi",
    title: "API Platform Engineer",
    shape: "gateway",
    period: "Sep 2025 to present",
    place: "Canada",
    summary:
      "I’m on the global team that runs the bank’s API gateway platform, Apigee Edge Private Cloud, from development through production.",
    duties: [
      {
        title: "Restore production when it breaks",
        body: "I detect, diagnose and resolve incidents with Prometheus, Dynatrace, ELK and Linux command-line tools. Load tests and gateway logs show me where performance and security problems are.",
        shape: "monitoring",
        caption: "Rows of live signals. Orange is trouble.",
      },
      {
        title: "Change a live platform with no interruption",
        body: "I plan and carry out changes without taking the service down, including TLS between the load balancers and the gateway. Each one ships through ServiceNow in a regulated bank, alongside architects, firewall and cybersecurity teams.",
        shape: "loop",
        caption: "The DevOps loop: build, ship, run, repeat.",
      },
      {
        title: "Patch and deploy servers through code",
        body: "My Ansible playbooks, run through Ansible Tower, patch security vulnerabilities on 250+ servers across dev, staging and production. They also handle deployments and configuration on Red Hat Enterprise Linux.",
        shape: "fleet",
        caption: "Each tile is a server. Orange ones still need the patch.",
      },
      {
        title: "Secure APIs from client to backend",
        body: "I design and build API proxies with OAuth 2.0, JWT, quota and spike arrest policies, plus custom JavaScript and Python. TLS and mTLS protect traffic in both directions.",
        shape: "gateway",
        caption:
          "Each strand is a request. The ring is the gateway that checks it.",
      },
      {
        title: "Take repetitive work off the team",
        body: "I build internal tools and dashboards in Node.js, Python and JavaScript.",
        shape: "code",
        caption: "Code that does the routine jobs.",
      },
      {
        title: "Use AI to work efficiently",
        body: "I use an AI coding assistant in my day-to-day engineering work to speed up development.",
        shape: "network",
        caption: "Signals passing through a neural network.",
      },
    ],
  },
  {
    company: "Cloudside Technologies",
    title: "Software Engineer",
    shape: "code",
    period: "Dec 2021 to Nov 2022",
    place: "India (remote)",
    summary:
      "I built and maintained enterprise web applications and the REST APIs behind them, in a microservices architecture. Searce has since acquired the company.",
    duties: [
      {
        title: "Run services on Google Cloud",
        body: "I containerized microservices on Google Kubernetes Engine with autoscaling, ingress routing and health checks, and wrote Terraform to provision the environments.",
        shape: "cluster",
        caption: "Seven nodes working as one cluster.",
      },
      {
        title: "Ship across the whole stack",
        body: "I built features in Angular, React and TypeScript, backed by REST APIs in Node.js, Python and Flask, and integrated third-party services.",
        shape: "code",
        caption: "Front end, back end and everything between.",
      },
      {
        title: "Keep releases reliable",
        body: "I wrote unit tests that kept releases reliable across several services, reviewed code, and resolved production issues on the front end and back end.",
        shape: "loop",
        caption: "Test, release, repeat.",
      },
    ],
  },
];

export type Project = {
  id: "kubernetes" | "pentest" | "ghidra" | "cipher";
  title: string;
  body: string;
  stack: string[];
};

export const projects: Project[] = [
  {
    id: "kubernetes",
    title: "Kubernetes platform with GitOps",
    body: "A kubeadm cluster on Rocky Linux virtual machines. Cilium handles networking, Argo CD deploys from Git, and Sealed Secrets keeps credentials safe in the repository.",
    stack: ["Kubernetes", "Cilium", "Argo CD", "Sealed Secrets"],
  },
  {
    id: "pentest",
    title: "Automated web penetration testing agent",
    body: "A Python agent that drives a real browser and runs attack tools against DVWA, a deliberately vulnerable test app.",
    stack: ["Python", "Playwright", "sqlmap", "XSStrike"],
  },
  {
    id: "ghidra",
    title: "Ghidra extension for command injection",
    body: "A team project that scans compiled programs for possible OS command injection.",
    stack: ["Ghidra", "Reverse engineering"],
  },
  {
    id: "cipher",
    title: "Data Cipher",
    body: "A web app that encrypts and decrypts files with AES-128 and a custom password.",
    stack: ["PHP", "AES-128"],
  },
];

export type Context = "bnp" | "cloudside" | "projects";

export const contexts: { id: Context; label: string }[] = [
  { id: "bnp", label: "BNP Paribas" },
  { id: "cloudside", label: "Cloudside" },
  { id: "projects", label: "Own projects" },
];

export const toolGroups: {
  title: string;
  tools: { name: string; used: Context[] }[];
}[] = [
  {
    title: "API platform and security",
    tools: [
      { name: "Apigee Edge Private Cloud", used: ["bnp"] },
      { name: "Apigee X", used: ["cloudside"] },
      { name: "OAuth 2.0", used: ["bnp"] },
      { name: "JWT", used: ["bnp"] },
      { name: "TLS and mTLS", used: ["bnp"] },
      { name: "REST APIs", used: ["bnp", "cloudside"] },
      { name: "sqlmap", used: ["projects"] },
      { name: "XSStrike", used: ["projects"] },
      { name: "Ghidra", used: ["projects"] },
    ],
  },
  {
    title: "Automation and infrastructure",
    tools: [
      { name: "Ansible", used: ["bnp"] },
      { name: "Ansible Tower", used: ["bnp"] },
      { name: "RHEL", used: ["bnp"] },
      { name: "Rocky Linux", used: ["projects"] },
      { name: "Kubernetes", used: ["cloudside", "projects"] },
      { name: "Docker", used: ["cloudside"] },
      { name: "Google Cloud", used: ["cloudside"] },
      { name: "Terraform", used: ["cloudside"] },
      { name: "Argo CD", used: ["projects"] },
      { name: "Cilium", used: ["projects"] },
    ],
  },
  {
    title: "Monitoring and operations",
    tools: [
      { name: "Prometheus", used: ["bnp"] },
      { name: "Dynatrace", used: ["bnp"] },
      { name: "ELK", used: ["bnp"] },
      { name: "OpenSearch", used: ["bnp"] },
      { name: "ServiceNow", used: ["bnp"] },
    ],
  },
  {
    title: "Development",
    tools: [
      { name: "Python", used: ["bnp", "cloudside", "projects"] },
      { name: "JavaScript", used: ["bnp", "cloudside"] },
      { name: "TypeScript", used: ["cloudside", "projects"] },
      { name: "Node.js", used: ["bnp", "cloudside"] },
      { name: "React", used: ["cloudside", "projects"] },
      { name: "Angular", used: ["cloudside"] },
      { name: "Flask", used: ["cloudside"] },
      { name: "Playwright", used: ["projects"] },
    ],
  },
];

export const education = [
  {
    title: "MEng, Information Systems Security",
    place: "Concordia University",
    period: "2023 to 2024",
  },
  {
    title: "BE, Computer Science",
    place: "Visvesvaraya Technological University, India",
    period: "2017 to 2021",
  },
];

const credly = (id: string) => `https://www.credly.com/badges/${id}`;

export const credentials = [
  {
    title: "Professional Cloud Architect",
    issuer: "Google Cloud",
    date: "May 2025",
    kind: "Certification",
    href: credly("dd4c5a79-efec-404f-b341-0606438685f3"),
  },
  {
    title: "Practical Junior Penetration Tester (PJPT)",
    issuer: "TCM Security",
    date: "Jan 2024",
    kind: "Certification",
    href: "https://www.credential.net/e1ed5fdb-ce2f-4a3d-b4bb-f0e68b67dea1",
  },
  {
    title: "Build Infrastructure with Terraform",
    issuer: "Google Cloud",
    date: "Apr 2025",
    kind: "Skill badge",
    href: credly("f1806f6c-efaf-4cbe-abee-167903e7c4db"),
  },
  {
    title: "Cloud Architecture: Design, Implement, and Manage",
    issuer: "Google Cloud",
    date: "Apr 2025",
    kind: "Skill badge",
    href: credly("72dd3161-7c50-4a42-aea4-e46ccd82ac39"),
  },
  {
    title: "Optimize Costs for Google Kubernetes Engine",
    issuer: "Google Cloud",
    date: "Apr 2025",
    kind: "Skill badge",
    href: credly("d2054a0c-3396-4b94-884c-335137bb31df"),
  },
  {
    title: "Deploy and Manage Apigee X",
    issuer: "Google Cloud",
    date: "Apr 2025",
    kind: "Skill badge",
    href: credly("2c3dfd44-85f5-42f0-98d1-2898641f9368"),
  },
];
