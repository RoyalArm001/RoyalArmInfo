export type Lang = "hy" | "en" | "ru";

export type Localized<T = string> = Record<Lang, T>;

export type SectionId =
  | "home"
  | "about"
  | "projects"
  | "infrastructure"
  | "stack"
  | "contact";

export type ProjectCategoryId =
  | "all"
  | "network-infrastructure"
  | "enterprise-it"
  | "virtualization"
  | "vpn-remote"
  | "web-development"
  | "network-automation"
  | "cloud-infrastructure"
  | "it-security";

export interface ProjectItem {
  id: string;
  code: string;
  category: Exclude<ProjectCategoryId, "all">;
  blueprint:
    | "topology"
    | "rack"
    | "cluster"
    | "tunnel"
    | "dashboard"
    | "pipeline"
    | "edge"
    | "shield";
  title: Localized;
  summary: Localized;
  stack: string[];
  statusLabel: Localized;
  caseStudy: {
    scope: Localized;
    architecture: Localized;
    components: Localized<string[]>;
    deliverables: Localized<string[]>;
  };
}

export type TopologyIconKey =
  | "globe"
  | "cloud"
  | "shield"
  | "flame"
  | "router"
  | "lock"
  | "network"
  | "wifi"
  | "server"
  | "database"
  | "archive"
  | "monitor";

export interface TopologyDevice {
  id: string;
  label: string;
  sublabel: Localized;
  zone: Localized;
  icon: TopologyIconKey;
  position: { x: number; y: number };
  tier: "edge" | "security" | "core" | "compute" | "endpoint";
  protocols: string[];
  description: Localized;
  responsibilities: Localized<string[]>;
  securityNotes: Localized;
}

export interface TopologyLink {
  id: string;
  source: string;
  target: string;
  label: string;
  sourceHandle?: string;
  targetHandle?: string;
  durationSec: number;
  highlight?: boolean;
}

export interface SkillGroup {
  id: "networking" | "systems" | "development";
  code: string;
  title: Localized;
  description: Localized;
  items: string[];
}

export interface ServiceItem {
  id: string;
  code: string;
  icon:
    | "network"
    | "sliders"
    | "server"
    | "shield"
    | "lock"
    | "code"
    | "terminal"
    | "compass";
  title: Localized;
  description: Localized;
}

export interface ContactChannel {
  id: "email" | "github" | "linkedin" | "telegram";
  label: string;
  value: string;
  href: string;
  isPlaceholder: boolean;
  note: Localized;
}
