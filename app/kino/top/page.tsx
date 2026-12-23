import { queryMovies } from "../../../lib/kino/queries";
import CatalogGridClient from "../components/CatalogGridClient";

export const dynamic = "force-dynamic";

export default function TopPage() {
  const { items, total } = queryMovies({ playableOnly: true, sort: "rating", limit: 24 });
  return <CatalogGridClient title="Լավագույն ֆիլմեր" subtitle="Ամենաբարձր վարկանիշով ֆիլմերը" items={items} feed={{tab:"top",sort:"rating",total}} />;
}
