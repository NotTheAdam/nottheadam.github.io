import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("HTML, styles and the complete module graph use one release version", () => {
  const indexUrl = new URL("../index.html", import.meta.url);
  const html = readFileSync(indexUrl, "utf8");
  const entries = [...html.matchAll(/(?:href|src)="(\.\/[^"]+\.(?:css|js)(?:\?[^"]*)?)"/g)]
    .map(match => new URL(match[1], indexUrl));
  assert.ok(entries.some(url => url.pathname.endsWith(".css")), "Stylesheet entry is missing");
  assert.ok(entries.some(url => url.pathname.endsWith(".js")), "JavaScript entry is missing");
  const version = entries[0].searchParams.get("v");
  assert.ok(version, "Every release needs an asset version");

  const visited = new Set();
  for (const url of entries) {
    assert.equal(url.searchParams.get("v"), version, "Release version mismatch in " + url.href);
    if (visited.has(url.href)) continue;
    visited.add(url.href);
    const source = readFileSync(url, "utf8");
    if (!url.pathname.endsWith(".js")) continue;
    for (const match of source.matchAll(/from\s+["'](\.[^"']+)["']/g)) {
      entries.push(new URL(match[1], url));
    }
  }
});
