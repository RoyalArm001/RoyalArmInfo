import assert from "node:assert/strict";
import http from "node:http";
import https from "node:https";

function get(url, headers) {
  return new Promise((resolve, reject) => {
    const transport = url.startsWith("https:") ? https : http;
    const request = transport.get(url, { headers }, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => { body += chunk; });
      response.on("end", () => resolve({ status: response.statusCode, headers: response.headers, body }));
      response.on("error", reject);
    });
    request.setTimeout(30000, () => request.destroy(new Error("Request timed out")));
    request.on("error", reject);
  });
}

// Run against a local production server without changing public DNS.
const origin = process.env.CHECK_ORIGIN || "http://127.0.0.1:3000";
const cases = [
  ["www.royalarm.uk", "/", 200],
  ["www.royalarm.uk", "/cv/en", 200],
  ["www.royalarm.uk", "/cv/hy", 200],
  ["it.royalarm.uk", "/", 200],
  ["it.royalarm.uk", "/specialists", 200],
  ["shop.royalarm.uk", "/", 200],
  ["shop.royalarm.uk", "/google-chrome", 200],
  ["ai.royalarm.uk", "/", 200],
  ["ai.royalarm.uk", "/hy", 200],
  ["ai.royalarm.uk", "/en", 200],
  ["ai.royalarm.uk", "/ru", 200],
  ["ai.royalarm.uk", "/translate", 200],
  ["ai.royalarm.uk", "/en/translate", 200],
  ["ai.royalarm.uk", "/ru/translate", 200],
  ["ai.royalarm.uk", "/opensearch.xml", 200],
  ["ai.royalarm.uk", "/manifest.webmanifest", 200],
  ["ai.royalarm.uk", "/downloads/RoyalArm-Search-NewTab-Extension.zip", 200],
  ["kinoarm.royalarm.uk", "/", 200],
  ["kinoarm.royalarm.uk", "/manifest.webmanifest", 200],
  ["film.royalarm.uk", "/", 200],
  ["film.royalarm.uk", "/manifest.webmanifest", 200],
  ["armeng.royalarm.uk", "/", 200],
  ["armeng.royalarm.uk", "/manifest.webmanifest", 200],
  ["armeng.royalarm.uk", "/robots.txt", 200],
  ["armeng.royalarm.uk", "/sitemap.xml", 200],
  ["armeng.royalarm.uk", "/assets/armeng/icon-192.svg", 200],
  ["armeng.royalarm.uk", "/api/armeng/version", 200],
  ["armeng.royalarm.uk", "/api/armeng/auth/status", 200],
  ["gen.royalarm.uk", "/", 200],
  ["gen.royalarm.uk", "/login", 200],
  ["gen.royalarm.uk", "/register", 200],
  ["gen.royalarm.uk", "/gen/assets/js/account.js", 200],
  ["gen.royalarm.uk", "/gen", 200],
  ["gen.royalarm.uk", "/index.html", 200],
  ["gen.royalarm.uk", "/mobile.html", 200],
  ["gen.royalarm.uk", "/gen/index.html", 200],
  ["gen.royalarm.uk", "/gen/mobile.html", 200],
  ["gen.royalarm.uk", "/gen/assets/css/base.css", 200],
  ["gen.royalarm.uk", "/gen/assets/js/tree.js", 200],
  ["gen.royalarm.uk", "/gen/img/icons/icon-192.png", 200],
  ["gen.royalarm.uk", "/manifest.webmanifest", 200],
  ["gen.royalarm.uk", "/sw.js", 200],
  ["gen.royalarm.uk", "/robots.txt", 200],
  ["sysadmin.royalarm.uk", "/", 200],
  ["sysadmin.royalarm.uk", "/robots.txt", 200],
  ["sysadmin.royalarm.uk", "/manifest.webmanifest", 200],
  ["sysadmin.royalarm.uk", "/sw.js", 200],
  ["sysadmin.royalarm.uk", "/assets/sysadmin/icon-192.svg", 200],
  ["sysadmin.royalarm.uk", "/assets/sysadmin/icon-512.svg", 200],
  ["www.royalarm.uk", "/manifest.webmanifest", 200],
  ["shop.royalarm.uk", "/manifest.webmanifest", 200],
  ["it.royalarm.uk", "/sw.js", 200],
  ["it.royalarm.uk", "/manifest.webmanifest", 200],
  ["shop.royalarm.uk", "/assets/software/7-zip.svg", 200],
  ["shop.royalarm.uk", "/robots.txt", 200],
  ["it.royalarm.uk", "/sitemap.xml", 200],
  ["shop.royalarm.uk", "/sitemap.xml", 200],
  ["www.royalarm.uk", "/shop?category=security", 308, "https://shop.royalarm.uk/?category=security"],
  // Internal /shop/* re-entry is passed through by proxy.js (reverse-proxy loop guard).
  ["shop.royalarm.uk", "/shop/google-chrome?source=tunnel", 200],
  ["www.royalarm.uk", "/it/specialists?source=tunnel", 308, "https://it.royalarm.uk/specialists?source=tunnel"],
  ["www.royalarm.uk", "/ai?q=test", 308, "https://ai.royalarm.uk/?q=test"],
  ["www.royalarm.uk", "/kino", 308, "https://kinoarm.royalarm.uk/"],
  ["www.royalarm.uk", "/film", 308, "https://film.royalarm.uk/"],
  ["www.royalarm.uk", "/armeng", 308, "https://armeng.royalarm.uk/"],
  ["www.royalarm.uk", "/gen", 308, "https://gen.royalarm.uk/"],
];

for (const forwarded of [false, true]) {
  for (const [host, path, status, location] of cases) {
    const response = await get(`${origin}${path}`, forwarded
        ? { host: "localhost:3000", "x-forwarded-host": host, "x-forwarded-proto": "https" }
        : { host, "x-forwarded-proto": "https" });
    const label = `${forwarded ? "forwarded" : "host"} ${host}${path}`;
    assert.equal(response.status, status, label);
    if (location) assert.equal(response.headers.location, location, label);
    if (path.endsWith(".js")) assert.match(response.headers["content-type"], /javascript/, label);
    if (path.endsWith(".svg")) assert.match(response.headers["content-type"], /image\/svg/, label);
    const body = response.body;
    if (host === "gen.royalarm.uk" && ["/", "/login", "/register", "/gen", "/index.html", "/gen/index.html", "/mobile.html", "/gen/mobile.html"].includes(path)) {
      assert.match(response.headers["content-type"] || "", /^text\/html\b/i, label);
      assert.match(response.headers["x-robots-tag"] || "", /noindex/i, label);
      const mode = path === "/login" ? "login" : "register";
      assert.ok(body.includes(`data-view="${mode}"`), label);
      assert.ok(body.includes(`id="${mode}-form"`), label);
      assert.ok(body.includes("/gen/assets/js/account.js"), label);
      assert.ok(!/id="(tree-container|mFocusTree)"/.test(body), label);
    }
    if (path === "/robots.txt") {
      if (host === "gen.royalarm.uk" || host === "sysadmin.royalarm.uk") assert.ok(body.includes("Disallow: /"), label);
      else assert.ok(body.includes(`Sitemap: https://${host}/sitemap.xml`), label);
    }
    if (path === "/manifest.webmanifest") {
      const m = JSON.parse(body);
      const validStart = host === "gen.royalarm.uk" ? m.start_url === "/gen/index.html" : m.start_url === "/";
      assert.ok(m.name && validStart, label);
    }
    console.log(`PASS ${label}`);
  }
}
console.log(`Passed ${cases.length * 2} tunnel routing checks.`);
