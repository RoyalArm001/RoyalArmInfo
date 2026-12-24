import RestoredHome from "./portfolio/RestoredHome";
import { portfolioMetadata } from "./portfolio/portfolio-seo";

export const metadata = portfolioMetadata("en");

export default function HomePage() {
  return <RestoredHome lang="en" />;
}
