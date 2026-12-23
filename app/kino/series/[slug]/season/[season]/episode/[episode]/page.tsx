import { notFound } from "next/navigation";
import { getMediaDetail } from "../../../../../../../../lib/kino/queries";
import { getKinoContext } from "../../../../../../../../lib/kino/server-context";
import KinoPlayer from "../../../../../../components/KinoPlayer";

export const dynamic = "force-dynamic";

export default async function EpisodePage({
  params,
}: {
  params: Promise<{ slug: string; season: string; episode: string }>;
}) {
  const { slug, season, episode } = await params;
  const ctx = await getKinoContext();
  const detail = getMediaDetail(decodeURIComponent(slug), "series");
  if (!detail) notFound();
  const sNum = Number(season);
  const eNum = Number(episode);
  const ep = detail.episodes?.find((x) => x.season_number === sNum && x.episode_number === eNum);
  if (!ep) notFound();

  const sources = [
    ...(ep.embed_url
      ? [
          {
            id: ep.id,
            media_type: "episode" as const,
            media_id: ep.id,
            provider_id: null,
            label: `S${sNum}E${eNum}`,
            source_type: "embed" as const,
            url: ep.embed_url,
            language: (ep.language === "hy" || ep.language === "ru" ? ep.language : "en") as "hy" | "ru" | "en",
            quality: ep.quality || "HD",
            subtitles_json: "[]",
            priority: 1,
            status: "active" as const,
            last_checked_at: null,
            fail_count: 0,
          },
        ]
      : []),
    ...(ep.video_url
      ? [
          {
            id: ep.id + 100000,
            media_type: "episode" as const,
            media_id: ep.id,
            provider_id: null,
            label: `Direct S${sNum}E${eNum}`,
            source_type: ep.video_url.includes(".m3u8") ? ("hls" as const) : ("mp4" as const),
            url: ep.video_url,
            language: (ep.language === "hy" || ep.language === "ru" ? ep.language : "en") as "hy" | "ru" | "en",
            quality: ep.quality || "HD",
            subtitles_json: "[]",
            priority: 2,
            status: "active" as const,
            last_checked_at: null,
            fail_count: 0,
          },
        ]
      : []),
  ];

  return (
    <main className="kn-detail-body" style={{ paddingTop: 28 }} id="main-content">
      <a href={`${ctx.basePath}/series/${detail.slug}`} className="kn-pill" style={{ width: "fit-content" }}>
        ← {detail.title_hy}
      </a>
      <h1 style={{ margin: 0, fontSize: 28 }}>
        {detail.title_hy} — S{sNum}E{eNum}: {ep.title}
      </h1>
      {ep.overview && <p style={{ margin: 0, color: "var(--kn-muted)" }}>{ep.overview}</p>}
      <KinoPlayer mediaType="series" mediaId={detail.id} title={ep.title} sources={sources} trailerUrl={detail.trailer_url} />
    </main>
  );
}
