import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMediaDetail } from "../../../../lib/kino/queries";
import { getKinoContext } from "../../../../lib/kino/server-context";
import DetailClient from "../../components/DetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const ctx = await getKinoContext();
  const detail = getMediaDetail(decodeURIComponent(slug), "series");
  if (!detail) notFound();
  const title = `${(ctx.defaultLang === "en" ? detail.title_en : detail.title_hy)}${detail.release_year ? ` (${detail.release_year})` : ""} — ${ctx.siteName}`;
  const desc = ((ctx.defaultLang === "en" ? detail.description_en : detail.description_hy) || detail.description_en || "").slice(0, 160);
  const url = `${ctx.origin}/series/${encodeURIComponent(detail.slug)}`;
  return {
    title: { absolute: title },
    description: desc,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: desc,
      url,
      type: "video.tv_show",
      images: detail.poster_url ? [{ url: detail.poster_url, alt: (ctx.defaultLang === "en" ? detail.title_en : detail.title_hy) }] : undefined,
    },
  };
}

export default async function SeriesDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ctx = await getKinoContext();
  const detail = getMediaDetail(decodeURIComponent(slug), "series");
  if (!detail) notFound();

  const schema = {
    "@context": "https://schema.org",
    "@type": "TVSeries",
    name: (ctx.defaultLang === "en" ? detail.title_en : detail.title_hy),
    description: (ctx.defaultLang === "en" ? detail.description_en : detail.description_hy) || detail.description_en,
    image: detail.poster_url ? new URL(detail.poster_url, ctx.origin).href : undefined,
    startDate: detail.release_year ? String(detail.release_year) : undefined,
    url: `${ctx.origin}/series/${detail.slug}`,
    genre: detail.genres.map((g) => g.name_en),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <DetailClient detail={detail} />
    </>
  );
}
