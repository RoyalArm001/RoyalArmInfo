import Portfolio from "../portfolio/Portfolio";
import { portfolioMetadata, portfolioStructuredData } from "../portfolio/seo";

export const metadata = portfolioMetadata("hy");

export default function HyHomePage() {
  return <Portfolio initialLang="hy" structuredData={portfolioStructuredData("hy")} />;
}
