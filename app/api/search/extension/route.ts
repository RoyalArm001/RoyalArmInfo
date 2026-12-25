// Redirects legacy /api/search/extension requests to the static bundled
// Manifest V3 extension package (zero Worker CPU overhead, includes real icons
// and locally bundled newtab.html with zero blank redirect screens).
export function GET() {
  return new Response(null, {
    status: 302,
    headers: { Location: "/downloads/RoyalArm-Search-NewTab-Extension.zip" },
  });
}
