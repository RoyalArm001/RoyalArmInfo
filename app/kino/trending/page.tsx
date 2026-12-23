import { queryMovies } from "../../../lib/kino/queries";
import CatalogGridClient from "../components/CatalogGridClient";

export const dynamic = "force-dynamic";

export default function TrendingPage() {
  const { items, total } = queryMovies({ playableOnly: true, sort: "views", limit: 24 });
  return <CatalogGridClient title="Թրենդային" subtitle="Ամենադիտված ֆիլմերը" items={items} feed={{tab:"trending",sort:"views",total}} />;
}
