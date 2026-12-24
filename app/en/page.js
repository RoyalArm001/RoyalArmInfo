import Portfolio from "../portfolio/Portfolio";
import { portfolioMetadata, portfolioStructuredData } from "../portfolio/seo";

export const metadata = portfolioMetadata("en");

export default function EnHomePage() {
  return <Portfolio initialLang="en" structuredData={portfolioStructuredData("en")} />;
}
