import Portfolio from "../portfolio/Portfolio";
import { portfolioMetadata, portfolioStructuredData } from "../portfolio/seo";

export const metadata = portfolioMetadata("ru");

export default function RuHomePage() {
  return <Portfolio initialLang="ru" structuredData={portfolioStructuredData("ru")} />;
}
