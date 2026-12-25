import Error404Intro from "./portfolio/intro/Error404Intro";
import { portfolioMetadata, portfolioStructuredData } from "./portfolio/seo";

// Real homepage returns HTTP 200 with full SEO metadata while Phase 01 plays.
export const metadata = portfolioMetadata("en");

export default function HomePage() {
  return <Error404Intro structuredData={portfolioStructuredData("en")} />;
}
