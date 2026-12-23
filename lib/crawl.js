// Keep the generated robots.txt and the subdomain proxy responses in sync.
export const crawlRules = {
  userAgent: ["*", "AdsBot-Google", "AdsBot-Google-Mobile", "Mediapartners-Google"],
  allow: "/",
  disallow: ["/api/", "/admin"],
};

export function robotsText(host) {
  return [
    ...crawlRules.userAgent.map(agent => "User-agent: " + agent),
    "Allow: " + crawlRules.allow,
    ...crawlRules.disallow.map(path => "Disallow: " + path),
    "",
    "Sitemap: https://" + host + "/sitemap.xml",
    "",
  ].join("\n");
}
