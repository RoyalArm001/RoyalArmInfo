import RestoredHome from "../portfolio/RestoredHome";
import { portfolioMetadata } from "../portfolio/portfolio-seo";

export const metadata = portfolioMetadata("hy");

export default function HyHomePage() {
  return <RestoredHome lang="hy" />;
}
