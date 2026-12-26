import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { parseQuery, transliterateToLatin } from "../lib/search/intent.ts";
import { isAllowedOrigin, isSafeOllamaBaseUrl, isSafePublicHttpsUrl, verifyTotp } from "../lib/security.ts";
import { MIN_TRUST, normalize, trustOf } from "../app/api/search/trust.ts";

test("parseQuery detects Armenian weather intent and city", () => {
  const p = parseQuery("Եղանակը Երևանում");
  assert.equal(p.lang, "hy");
  assert.ok(p.intents.includes("weather"));
  assert.equal(p.weatherCity?.name, "Երևան");
});

test("parseQuery extracts site: filter, exact phrases, and MikroTik/OpenWrt intents", () => {
  const p = parseQuery('"WiFi Bridge" site:openwrt.org OpenWrt');
  assert.equal(p.siteFilter, "openwrt.org");
  assert.deepEqual(p.phrases, ["wifi bridge"]);
  assert.ok(p.intents.includes("it_support"));
  assert.ok(p.intents.includes("code"));
});

test("parseQuery detects movie/cartoon and shopping intents in Armenian", () => {
  const m = parseQuery("լավագույն մուլտֆիլմեր");
  assert.ok(m.intents.includes("movies"));
  const s = parseQuery("Samsung S25 Ultra գինը Հայաստանում");
  assert.ok(s.intents.includes("shopping"));
  assert.ok((s.englishHint || "").includes("Samsung"));
});

test("transliterateToLatin converts Armenian and Russian text", () => {
  assert.equal(transliterateToLatin("Երևան"), "erevan");
  assert.equal(transliterateToLatin("Москва"), "moskva");
  assert.equal(transliterateToLatin("OpenWrt"), null);
});

test("trustOf prioritizes official domains and blocks gen.royalarm.uk", () => {
  assert.ok(trustOf("https://help.mikrotik.com/docs/") >= MIN_TRUST);
  assert.ok(trustOf("https://openwrt.org/docs/") >= MIN_TRUST);
  assert.equal(trustOf("https://gen.royalarm.uk/"), 0);
  assert.equal(trustOf("http://example.com/"), 0);
  assert.equal(normalize("https://www.openwrt.org/docs/?utm_source=x&fbclid=y"), "openwrt.org/docs");
});

test("SSRF guard rejects local/private hosts and non-HTTPS", () => {
  assert.equal(isSafePublicHttpsUrl("https://api.github.com/search"), true);
  assert.equal(isSafePublicHttpsUrl("http://api.github.com/search"), false);
  assert.equal(isSafePublicHttpsUrl("https://127.0.0.1/admin"), false);
  assert.equal(isSafePublicHttpsUrl("https://169.254.169.254/latest/meta-data"), false);
  assert.equal(isSafePublicHttpsUrl("https://192.168.1.1/"), false);
  assert.equal(isSafeOllamaBaseUrl("http://127.0.0.1:11434"), "http://127.0.0.1:11434");
  assert.equal(isSafeOllamaBaseUrl("http://evil.example.com:11434"), null);
});

test("CORS origin allowlist rejects untrusted origins", () => {
  assert.equal(isAllowedOrigin("https://ai.royalarm.uk"), true);
  assert.equal(isAllowedOrigin("https://kinoarm.royalarm.uk"), true);
  assert.equal(isAllowedOrigin("https://evil.example.com"), false);
});

test("verifyTotp validates current RFC 6238 code and rejects wrong code", () => {
  // Base32 encoding of "12345678901234567890"
  const secretB32 = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  const secretBuf = Buffer.from("12345678901234567890");
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const mac = createHmac("sha1", secretBuf).update(counter).digest();
  const off = mac[mac.length - 1] & 0x0f;
  const num =
    ((mac[off] & 0x7f) << 24) |
    ((mac[off + 1] & 0xff) << 16) |
    ((mac[off + 2] & 0xff) << 8) |
    (mac[off + 3] & 0xff);
  const validCode = String(num % 1_000_000).padStart(6, "0");
  assert.equal(verifyTotp(secretB32, validCode), true);
  assert.equal(verifyTotp(secretB32, "000000"), validCode === "000000");
});
