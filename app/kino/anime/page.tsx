import { listGenres, queryMovies } from "../../../lib/kino/queries";
import CatalogGridClient from "../components/CatalogGridClient";

export const dynamic = "force-dynamic";

export default function AnimePage() {
  const { items, total } = queryMovies({ category: "anime", sort: "rating", limit: 24 });
  return (
    <CatalogGridClient
      title="Անիմե"
      subtitle={`${total} անիմե ֆիլմ և կարճամետրաժ`}
      items={items} feed={{tab:"anime",sort:"rating",total}}
      genres={listGenres()}
    />
  );
}
