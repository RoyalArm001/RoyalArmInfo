import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Search from "../search";
import { isLang, SUPPORTED_LANGS } from "../i18n";

import { searchMetadata } from "../seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return SUPPORTED_LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return searchMetadata("search", lang);
}

export const viewport = { themeColor: "#14385c", viewportFit: "cover" };

export default async function LocalizedSearchPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <>
      <link
        rel="search"
        type="application/opensearchdescription+xml"
        title="Search"
        href="/opensearch.xml"
      />
      <Search initialLang={lang} />
    </>
  );
}
