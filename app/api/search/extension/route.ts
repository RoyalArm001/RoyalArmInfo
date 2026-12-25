// Redirects legacy /api/search/extension requests to the static bundled
// Manifest V3 extension package (zero Worker CPU overhead, includes real icons
// and locally bundled newtab.html with zero blank redirect screens).
export function GET(request: Request) {
  const target = new URL("/downloads/RoyalArm-Search-NewTab-Extension.zip", request.url);
  return Response.redirect(target, 302);
}
