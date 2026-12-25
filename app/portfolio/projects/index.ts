import type { ProjectItem } from "./types";
import { automationProject } from "./items/automation";
import { infrastructureProject } from "./items/infrastructure";
import { networkingProject } from "./items/networking";
import { serversProject } from "./items/servers";
import { softwareProject } from "./items/software";
import { websitesProject } from "./items/websites";

export const PROJECTS: ProjectItem[] = [
  websitesProject,
  softwareProject,
  networkingProject,
  serversProject,
  automationProject,
  infrastructureProject,
];

export { PROJECT_FILTERS, PROJECTS_COPY } from "./meta";
export type { FilterCategory, ProjectCategory, ProjectItem } from "./types";
