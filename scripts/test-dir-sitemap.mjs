// Directory people in the sitemap: published rows only, list people skipped, lastmod from the row.
import { directorySitemapEntries } from "../lib/dir/sitemap.ts";
let failed = 0;
const assert = (n, c) => { if (!c) { failed++; console.error("FAIL", n); } else console.log("ok  ", n); };
const abs = (p) => "https://ellafive.com" + p;
const fb = new Date("2026-12-06T00:00:00Z");
const out = directorySitemapEntries([
  { slug: "ayda-oz", updated_at: "2026-12-05T10:00:00Z", overview_at: "2026-12-06T09:00:00Z" },
  { slug: "aarush-selvan", updated_at: "2026-12-04T10:00:00Z", overview_at: null },
  { slug: "igor-babuschkin", updated_at: "2026-12-01T00:00:00Z" },
  { slug: "no-dates" },
  { slug: "ayda-oz" },
  { slug: "Bad Slug!" },
], new Set(["igor-babuschkin"]), fb, abs);
assert("list people are not duplicated", !out.some((e) => e.url.includes("igor")));
assert("bad slugs and duplicates are dropped", out.length === 3);
assert("urls are /people/<slug>", out.every((e) => /^https:\/\/ellafive\.com\/people\/[a-z0-9-]+$/.test(e.url)));
assert("lastmod is the later of the two dates", out.find((e) => e.url.endsWith("ayda-oz")).lastModified.toISOString() === "2026-12-06T09:00:00.000Z");
assert("lastmod falls back when there are no dates", out.find((e) => e.url.endsWith("no-dates")).lastModified.getTime() === fb.getTime());
process.exit(failed ? 1 : 0);
