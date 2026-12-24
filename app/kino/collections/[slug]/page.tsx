import { notFound } from "next/navigation";
import { KINO_COLLECTIONS } from "../../../../lib/kino/collections";
import { listGenres, queryMovies } from "../../../../lib/kino/queries";
import { getKinoContext } from "../../../../lib/kino/server-context";
import CatalogGridClient from "../../components/CatalogGridClient";

export const dynamic = "force-dynamic";

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const col = KINO_COLLECTIONS.find((c) => c.slug === slug);
  if (!col) notFound();
  const { defaultLang } = await getKinoContext();
  const { items } = queryMovies({ playableOnly: true, limit: 100 });
  const filtered = items.filter(col.match);

  return (
    <CatalogGridClient
      title={col.title[defaultLang]}
      subtitle={`${col.subtitle[defaultLang]} (${filtered.length})`}
      items={filtered}
      genres={listGenres()}
    />
  );
}
