import { listGenres, queryMovies } from "../../../lib/kino/queries";
import CatalogGridClient from "../components/CatalogGridClient";

export const dynamic = "force-dynamic";

export default function ArmenianPage() {
  const { items, total } = queryMovies({ category: "armenian", sort: "rating", limit: 24 });
  return (
    <CatalogGridClient
      title="Հայկական ֆիլմեր"
      subtitle={`${total} հայկական կինոյի վերնագիր`}
      items={items} feed={{tab:"armenian",sort:"rating",total}}
      genres={listGenres()}
    />
  );
}
