import { listGenres, queryMovies } from "../../../lib/kino/queries";
import CatalogGridClient from "../components/CatalogGridClient";

export const dynamic = "force-dynamic";

export default function MoviesPage() {
  const { items, total } = queryMovies({ sort: "rating", limit: 24 });
  const genres = listGenres();
  return (
    <CatalogGridClient
      title="Բոլոր ֆիլմերը"
      subtitle={`Ընդամենը ${total} ֆիլմ կատալոգում`}
      items={items} feed={{tab:"movies",sort:"rating",total}}
      genres={genres}
    />
  );
}
