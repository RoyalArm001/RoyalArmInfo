import Search from "./search";

import { searchMetadata } from "./seo";

export const metadata = searchMetadata("search");

export const viewport = { themeColor: "#14385c", viewportFit: "cover" };

export default function Page() {
  return (
    <>
      <link
        rel="search"
        type="application/opensearchdescription+xml"
        title="Search"
        href="/opensearch.xml"
      />
      <Search />
    </>
  );
}
