import type { WelcomeLang } from "../welcome/WelcomeHeader";

export type ProjectCategory =
  | "WEBSITES"
  | "SOFTWARE"
  | "NETWORKING"
  | "SERVERS"
  | "AUTOMATION"
  | "INFRASTRUCTURE";

export type FilterCategory = "ALL" | ProjectCategory;

export type LocalizedText = Record<WelcomeLang, string>;
export type LocalizedList = Record<WelcomeLang, string[]>;

export interface ArchitectureNode {
  id: string;
  label: string;
  sublabel?: string;
}

export interface ProjectGalleryItem {
  id: string;
  src: string | null;
  caption: LocalizedText;
  kind: "image" | "diagram" | "demo";
}

export interface ProjectItem {
  id: string;
  number: string;
  category: ProjectCategory;
  name: LocalizedText;
  shortDescription: LocalizedText;
  tags: string[];
  screenshot: string | null;
  liveUrl: string | null;
  githubUrl: string | null;
  demoUrl: string | null;
  isPlaceholder: boolean;
  architectureKind: "web" | "software" | "network";
  architectureImage: string | null;
  architectureNodes: ArchitectureNode[];
  caseStudy: {
    overview: LocalizedText;
    whatICreated: LocalizedText;
    problem: LocalizedText;
    solution: LocalizedText;
    howIBuiltIt: LocalizedText;
    challengesAndSolutions: LocalizedList;
    finalResult: LocalizedText;
  };
  gallery: ProjectGalleryItem[];
}
