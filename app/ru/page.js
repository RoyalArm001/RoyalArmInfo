import RestoredHome from "../portfolio/RestoredHome";
import { portfolioMetadata } from "../portfolio/portfolio-seo";

export const metadata = portfolioMetadata("ru");

export default function RuHomePage() {
  return <RestoredHome lang="ru" />;
}
