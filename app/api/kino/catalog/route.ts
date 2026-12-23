import { ensureKinoScheduler } from "../../../../lib/kino/importer";
import { getHomeCatalog } from "../../../../lib/kino/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  ensureKinoScheduler();
  return Response.json(getHomeCatalog(), {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=180" },
  });
}
