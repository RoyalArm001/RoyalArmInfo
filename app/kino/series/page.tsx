import { listGenres, querySeries } from "../../../lib/kino/queries";
import CatalogGridClient from "../components/CatalogGridClient";

export const dynamic = "force-dynamic";

export default function SeriesPage() {
  const { items, total } = querySeries({ sort: "rating", limit: 24 });
  const genres = listGenres();
  return (
    <CatalogGridClient
      title="Սերիալներ"
      subtitle={`${total} սերիալ`}
      items={items} feed={{tab:"series",sort:"rating",total}}
      genres={genres}
    />
  );
}
