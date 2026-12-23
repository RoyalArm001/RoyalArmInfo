import { notFound } from "next/navigation";
import { listGenres, queryMovies, querySeries } from "../../../../lib/kino/queries";
import CatalogGridClient from "../../components/CatalogGridClient";

export const dynamic = "force-dynamic";

export default async function GenreDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const genres = listGenres();
  const current = genres.find((g) => g.slug === slug);
  if (!current) notFound();
  const movies = queryMovies({ genreSlug: slug, limit: 48 }).items;
  const series = querySeries({ genreSlug: slug, limit: 24 }).items;
  return (
    <CatalogGridClient
      title={current.name_hy}
      subtitle={`${current.name_en} · ${movies.length + series.length} վերնագիր`}
      items={[...movies, ...series]}
      genres={genres}
      activeGenre={slug}
    />
  );
}
