import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  sanitizeGenPhotoUrl,
  sanitizeGenSocialUrl,
  validateAndNormalizeTree,
  signGenResetToken,
  verifyGenResetToken,
} from "../lib/gen-tree.ts";

test("validateAndNormalizeTree deduplicates, syncs parentId/fatherId, breaks cycles, and sanitizes URLs", () => {
  const safePng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  const { people, branches } = validateAndNormalizeTree(
    [
      { id: "1", name: "Root", parentId: "1", photoUrl: safePng, socialUrl: "https://example.com/u" },
      { id: "1", name: "Duplicate Root", parentId: null },
      { id: "2", name: "Cycle A", fatherId: "3", photoUrl: "data:image/svg+xml;base64,PHN2Zy8+", socialUrl: "javascript:alert(1)" },
      { id: "3", name: "Cycle B", parentId: "2", birthYear: 1990, deceased: true, spouse: "Աննա" },
      { id: "4", name: "Valid Child", fatherId: "1", birthYear: 2010 },
      { id: "5", name: "Missing Parent", parentId: "999" },
    ],
    [
      { clan: "A", name: "Ճյուղ A", color: "#55C9A5" },
      { clan: "A", name: "Duplicate", color: "#ffffff" },
      { clan: "B", name: "Invalid Color", color: "javascript:bad" },
    ],
  );

  assert.equal(people.length, 5);
  const byId = Object.fromEntries(people.map((p) => [p.id, p]));

  // Self-parent broken & safe PNG preserved
  assert.equal(byId["1"].parentId, null);
  assert.equal(byId["1"].fatherId, null);
  assert.equal(byId["1"].photoUrl, safePng);
  assert.equal(byId["1"].socialUrl, "https://example.com/u");

  // Cycle broken & SVG/javascript XSS stripped
  assert.equal(byId["2"].parentId, null);
  assert.equal(byId["2"].photoUrl, "");
  assert.equal(byId["2"].socialUrl, "");
  assert.equal(byId["3"].deceased, true);
  assert.equal(byId["3"].status, "deceased");
  assert.equal(byId["3"].spouse, "Աննա");

  // fatherId synced to parentId
  assert.equal(byId["4"].parentId, "1");
  assert.equal(byId["4"].fatherId, "1");

  // Non-existent parent cleared
  assert.equal(byId["5"].parentId, null);

  // Branches deduplicated & color sanitized
  assert.equal(branches.length, 2);
  assert.equal(branches[0].color, "#55C9A5");
  assert.equal(branches[1].color, "#55C9A5");
});

test("sanitizeGenPhotoUrl & sanitizeGenSocialUrl block unsafe schemes", () => {
  assert.equal(sanitizeGenPhotoUrl("javascript:alert(1)"), "");
  assert.equal(sanitizeGenPhotoUrl("data:image/svg+xml;base64,abc"), "");
  assert.equal(sanitizeGenPhotoUrl("https://cdn.example.com/a.jpg"), "https://cdn.example.com/a.jpg");
  assert.equal(sanitizeGenSocialUrl("javascript:void(0)"), "");
  assert.equal(sanitizeGenSocialUrl("https://facebook.com/user"), "https://facebook.com/user");
});

test("GEN password reset tokens verify valid tokens and self-invalidate on hash change or expiry", () => {
  const hashBefore = "abcdef0123456789abcdef01";
  const hashAfter = "999999999999999999999999";

  const tok = signGenResetToken("42", hashBefore, 60_000);
  assert.equal(verifyGenResetToken(tok, hashBefore), "42");
  // Tampering fails
  assert.equal(verifyGenResetToken(tok + "x", hashBefore), null);
  // Password change automatically invalidates prior reset tokens
  assert.equal(verifyGenResetToken(tok, hashAfter), null);
  // Expired token fails
  const expired = signGenResetToken("42", hashBefore, -1000);
  assert.equal(verifyGenResetToken(expired, hashBefore), null);
});

test("public GEN static files do not leak legacy family names or personal phone numbers", () => {
  const peopleJs = readFileSync(new URL("../public/gen/data/people.js", import.meta.url), "utf8");
  const branchesJs = readFileSync(new URL("../public/gen/data/branches.js", import.meta.url), "utf8");
  const authorHtml = readFileSync(new URL("../public/gen/mobile-author.html", import.meta.url), "utf8");
  const contactHtml = readFileSync(new URL("../public/gen/mobile-contact.html", import.meta.url), "utf8");
  const swJs = readFileSync(new URL("../public/gen/sw.js", import.meta.url), "utf8");

  assert.doesNotMatch(peopleJs, /Մարտիրոս|Հարություն/);
  assert.doesNotMatch(branchesJs, /Մարտիրոս|Հարություն/);
  assert.doesNotMatch(authorHtml, /091733633/);
  assert.doesNotMatch(contactHtml, /091733633/);
  assert.match(swJs, /royalarm-gen-static-v5/);
});
