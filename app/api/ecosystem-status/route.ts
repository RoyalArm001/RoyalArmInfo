import { NextResponse } from "next/server";
import { getEcosystemControls } from "../../../lib/ecosystem-controls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const controls = await getEcosystemControls();
  return NextResponse.json(
    {
      ok: true,
      apps: controls.apps,
      registrations: controls.registrations,
      announcement: controls.announcement.enabled ? controls.announcement : { enabled: false, text: "", level: "info" },
      updatedAt: controls.updatedAt,
    },
    {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=60",
      },
    },
  );
}
