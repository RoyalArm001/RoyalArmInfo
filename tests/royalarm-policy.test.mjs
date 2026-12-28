import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { allowArmenia, allowGenWrite, genHeaders, isArmeniaRestrictedRequest, regionDenied, renderPrivacyNotice, GEN_POLICY_VERSION } from "../lib/gen-policy.ts";
import { shareTreeFields } from "../lib/gen-share.ts";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const connection = (host, country) => new Headers({
  host, "cf-ray": "test", "cf-connecting-ip": "192.0.2.1",
  ...(country === null ? {} : { "cf-ipcountry": country }),
});

test("Armenia-only restriction applies strictly to GEN, SysAdmin, and their APIs/alternative paths", () => {
  for (const host of ["gen.royalarm.uk", "sysadmin.royalarm.uk"]) {
    assert.equal(isArmeniaRestrictedRequest(host, "/"), true);
    assert.equal(allowArmenia(connection(host, "AM"), false), true);
    for (const country of [null, "XX", "T1", "GE", "DE", "US"]) {
      assert.equal(allowArmenia(connection(host, country), false), false);
    }
  }
  for (const path of ["/gen", "/gen/", "/gen/index.html", "/admin", "/admin/apps", "/api/gen/auth/login", "/api/gen/share/tree", "/api/admin/stats", "/api/v1/users", "/assets/sysadmin/app.js"]) {
    assert.equal(isArmeniaRestrictedRequest("royalarm.uk", path), true, `Expected restricted: ${path}`);
  }
  for (const host of ["royalarm.uk", "www.royalarm.uk", "royalarm.store", "www.royalarm.store", "kinoarm.royalarm.uk", "shop.royalarm.uk", "it.royalarm.uk", "ai.royalarm.uk", "armeng.royalarm.uk", "film.royalarm.uk"]) {
    assert.equal(isArmeniaRestrictedRequest(host, "/"), false, `Expected global: ${host}`);
    assert.equal(isArmeniaRestrictedRequest(host, "/api/search"), false);
    assert.equal(isArmeniaRestrictedRequest(host, "/api/armeng/login"), false);
    assert.equal(isArmeniaRestrictedRequest(host, "/api/kino/catalog"), false);
  }
  const local = new Headers({ host: "gen.localhost:3000" });
  assert.equal(allowArmenia(local, true), true);
  assert.equal(allowArmenia(local, false), false);
  assert.equal(allowArmenia(connection("gen.localhost", "FR"), true), false);
});

test("country denials are private HTML or API JSON scoped to GEN & SysAdmin with no account contents", async () => {
  const denial = regionDenied(true, false);
  assert.equal(denial.status, 403);
  assert.equal((await denial.json()).code, "REGION_RESTRICTED");
  assert.match(denial.headers.get("cache-control"), /no-store/);
  const html = await regionDenied(false, false).text();
  assert.match(html, /GEN-ը և SysAdmin-ը հասանելի են միայն Հայաստանից/);
  assert.doesNotMatch(html, /բոլոր ենթակայքերը հասանելի են միայն Հայաստանից/);
  assert.equal(await regionDenied(false, true).text(), "");
});

test("GEN browser changes must come from the same origin; non-browser API clients use route authorization", () => {
  const write = headers => new Request("https://gen.example.test/api/gen/tree", {
    method:"POST", headers:{host:"gen.example.test", ...headers},
  });
  assert.equal(allowGenWrite(write({origin:"https://gen.example.test","sec-fetch-site":"same-origin"})),true);
  assert.equal(allowGenWrite(write({origin:"https://else.example.test","sec-fetch-site":"same-site"})),false);
  assert.equal(allowGenWrite(write({cookie:"session=example"})),false);
  assert.equal(allowGenWrite(write({authorization:"Bearer example"})),true);
});

test("GEN documents use local scripts and privacy notices identify the current version", () => {
  const headers = genHeaders(new Headers());
  assert.equal(headers.get("referrer-policy"), "no-referrer");
  assert.match(headers.get("content-security-policy"), /script-src 'self';/);
  for (const file of ["features/gen/account.html","public/gen/index.html","public/gen/mobile.html","public/gen/backup.html","public/gen/mobile-stats.html"]) {
    assert.doesNotMatch(read(file), /<script(?![^>]*\bsrc=)[^>]*>/i);
  }
  const policy = renderPrivacyNotice(read("features/privacy.html"),"A & B","<address>","contact@example.test");
  assert.ok(policy.includes(GEN_POLICY_VERSION) && policy.includes("&lt;address&gt;") && policy.includes("A &amp; B"));
  assert.ok(read("features/gen/account.html").includes('name="policyVersion" value="' + GEN_POLICY_VERSION + '" required'));
  assert.ok(read("database/mysql/bridge.php").includes(GEN_POLICY_VERSION));
});

test("view links project family connections and exclude private data, even nested metadata", () => {
  const people = [
    {id:"A", name:"Test", fatherId:"B", birthYear:2000, residence:"private", photoUrl:"private",
      note:"private", documents:["private"], unions:[{partnerId:"C", place:"private"}], custom:"private"},
    {id:"B", name:"Parent", deceased:true, birthYear:1943, deathYear:2018, biography:"private"},
    {id:"C", name:"Partner", firstName:{unexpected:"private"}},
  ];
  const branches = [{clan:"grp", founderId:"B", metadata:"private"}];
  const view = shareTreeFields("view",people,branches);
  assert.equal(JSON.stringify(view).includes("private"),false);
  assert.equal(view.people[0].birthYear,undefined);
  assert.equal(view.people[1].deathYear,2018);
  assert.equal(view.people[0].fatherId,"B");
  assert.deepEqual(view.people[0].unions,[{partnerId:"C"}]);
  assert.equal(shareTreeFields("edit",people,branches).people[0].note,"private");
});

test("GEN password hashing stays Cloudflare Workers-safe (v3:10000) and never throws on high-iter hashes", () => {
  const src = read("lib/gen-auth.ts");
  assert.match(src, /const PBKDF2_ITERS = 10_000;/);
  assert.match(src, /const PBKDF2_MAX_WORKERS_ITERS = 100_000;/);
  assert.match(src, /pbkdf2Sync\(password, salt, PBKDF2_ITERS, 64, "sha512"\)/);
  assert.doesNotMatch(src, /promisify\(pbkdf2\)/);
  assert.match(src, /if \(iters > PBKDF2_MAX_WORKERS_ITERS\) return false;/);
});
