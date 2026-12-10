// IndexNow (https://www.indexnow.org): tell Bing, Yandex and other participating engines which URLs changed,
// so AI search tools that sit on those indexes pick up new list editions quickly. The key is public by
// design (engines fetch it from /<key>.txt to verify the host), so it lives in code and public/.
// Pings only ever fire on the production deployment of ellafive.com. Previews and local builds never ping.
import { abs, SITE } from "@/lib/data";
import { defaultVertical } from "@/lib/verticals";
import { profilePath } from "@/lib/people";
import { weeks } from "@/lib/weekly";

export const INDEXNOW_KEY = "dd16697803db22a77c209968f61c2ca6";
export const INDEXNOW_KEY_URL = `https://ellafive.com/${INDEXNOW_KEY}.txt`;
const ENDPOINT = "https://api.indexnow.org/indexnow";
const HOST = "ellafive.com";

/** True only on Vercel's production environment for ellafive.com. */
export function indexNowEnabled(): boolean {
  if (process.env.VERCEL_ENV !== "production") return false;
  try { return new URL(SITE).host === HOST; } catch { return false; }
}

/** URLs that change when lists update: home, the changed category pages and their people, the archive, and the agent files. */
export function listUpdateUrls(changed: string[], week?: string): string[] {
  const urls = new Set<string>([abs("/"), abs("/archive"), abs("/llms.txt"), abs("/llms-full.txt"), abs("/lists.json")]);
  if (week && weeks().includes(week)) urls.add(abs(`/archive/${week}`));
  for (const c of defaultVertical.categories) {
    if (!changed.includes(c.slug)) continue;
    urls.add(abs(`/${c.slug}`));
    for (const p of c.people) { const path = profilePath(p.name); if (path) urls.add(abs(path)); }
  }
  return [...urls];
}

export type IndexNowResult = { pinged: false; reason: string } | { pinged: true; status: number; urls: number };

/** POST changed URLs to IndexNow. No-op (and no network call) outside production. Never throws. */
export async function pingIndexNow(urls: string[]): Promise<IndexNowResult> {
  if (!indexNowEnabled()) return { pinged: false, reason: "not production" };
  const urlList = [...new Set(urls)].filter((u) => { try { return new URL(u).host === HOST; } catch { return false; } }).slice(0, 10000);
  if (!urlList.length) return { pinged: false, reason: "no urls" };
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: HOST, key: INDEXNOW_KEY, keyLocation: INDEXNOW_KEY_URL, urlList }),
      signal: AbortSignal.timeout(10_000),
    });
    return { pinged: true, status: res.status, urls: urlList.length };
  } catch (e) {
    return { pinged: false, reason: e instanceof Error ? e.message : "request failed" };
  }
}
