import { listGenres, queryMovies } from "../../../lib/kino/queries";
import CatalogGridClient from "../components/CatalogGridClient";

export const dynamic = "force-dynamic";

export default function CartoonsPage() {
  const { items, total } = queryMovies({ category: "cartoon", sort: "rating", limit: 24 });
  return (
    <CatalogGridClient
      title="Մուլտֆիլմեր"
      subtitle={`${total} անիմացիոն ֆիլմ և մուլտֆիլմ`}
      items={items} feed={{tab:"cartoons",sort:"rating",total}}
      genres={listGenres()}
    />
  );
}
