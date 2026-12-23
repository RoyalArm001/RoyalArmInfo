import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Translator from "../../translate/translator";
import { isLang, SUPPORTED_LANGS } from "../../i18n";

import { searchMetadata } from "../../seo";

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
  return searchMetadata("translate", lang);
}

export const viewport = { themeColor: "#14385c", viewportFit: "cover" };

export default async function LocalizedTranslatePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <Translator initialLang={lang} />;
}
