import assert from "node:assert/strict";
import test from "node:test";

import { contentHash, isPrivate } from "./indexnow.mjs";

const page = (text, chunk = "a") =>
  `<html><body><main><h1>${text}</h1><script>self.__next_f.push(${chunk})</script></main></body></html>`;

test("content hash ignores scripts and build-hashed asset names", () => {
  const one = page("Relay").replace("</main>", '<img src="/_next/static/chunk-a.js"></main>');
  const two = page("Relay", "b").replace("</main>", '<img src="/_next/static/chunk-b.js"></main>');
  assert.equal(contentHash(one), contentHash(two));
});

test("content hash changes when the visible page changes", () => {
  assert.notEqual(contentHash(page("Relay")), contentHash(page("Clipdesk")));
});

test("content hash ignores Cloudflare email obfuscation", () => {
  const mail = (key) =>
    page(
      `Write to <a href="/cdn-cgi/l/email-protection#${key}"><span data-cfemail="${key}">mail</span></a>`,
    );
  assert.equal(contentHash(mail("abc123")), contentHash(mail("def456")));
});

test("private, token, preview and API routes are excluded", () => {
  for (const path of [
    "/admin",
    "/admin/submissions",
    "/read/token",
    "/match/token",
    "/brief/token",
    "/report/x",
    "/studio",
    "/portal",
    "/preview/x",
    "/api/contact",
    "/careers/diagnostic/x",
    "/careers/status/x",
    "/search-index.json",
  ]) {
    assert.equal(isPrivate(path), true, path);
  }
});

test("public routes are included", () => {
  for (const path of [
    "/",
    "/services",
    "/read",
    "/match",
    "/work/relay",
    "/careers",
    "/guides/mvp-cost",
  ]) {
    assert.equal(isPrivate(path), false, path);
  }
});