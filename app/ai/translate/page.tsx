import Translator from "./translator";

import { searchMetadata } from "../seo";

export const metadata = searchMetadata("translate");

export const viewport = { themeColor: "#14385c", viewportFit: "cover" };

export default function TranslatePage() {
  return <Translator />;
}
