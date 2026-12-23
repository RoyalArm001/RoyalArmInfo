import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const rawHost = req.headers.get("x-forwarded-host")?.split(",")[0] || req.headers.get("host") || "ai.royalarm.uk";
  const host = rawHost.trim();
  const proto = host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
  const origin = `${proto}://${host.startsWith("www.") || host === "royalarm.uk" ? "ai.royalarm.uk" : host}`;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/" xmlns:moz="http://www.mozilla.org/2006/browser/search/">
  <ShortName>RoyalArm Search</ShortName>
  <Description>Որոնում աշխարհի վստահելի և հավաստի աղբյուրներում</Description>
  <InputEncoding>UTF-8</InputEncoding>
  <OutputEncoding>UTF-8</OutputEncoding>
  <Image height="32" width="32" type="image/png">${origin}/assets/royalarm-logo-32.png</Image>
  <Image height="192" width="192" type="image/png">${origin}/assets/royalarm-logo-192.png</Image>
  <Url type="text/html" method="get" template="${origin}/?q={searchTerms}"/>
  <Url type="application/x-suggestions+json" method="get" template="${origin}/api/search?suggest=1&amp;fmt=os&amp;q={searchTerms}"/>
  <moz:SearchForm>${origin}/</moz:SearchForm>
</OpenSearchDescription>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/opensearchdescription+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
