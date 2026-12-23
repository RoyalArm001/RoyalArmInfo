import { queryMovies } from "../../../lib/kino/queries";
import CatalogGridClient from "../components/CatalogGridClient";

export const dynamic = "force-dynamic";

export default function LatestPage() {
  const { items, total } = queryMovies({ sort: "latest", limit: 24 });
  return <CatalogGridClient title="Նոր ավելացված" subtitle="Վերջին ավելացված ֆիլմերը" items={items} feed={{tab:"latest",sort:"latest",total}} />;
}
