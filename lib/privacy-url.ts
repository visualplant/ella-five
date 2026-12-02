const ALLOWED_HOSTS = new Set(["ellafive.com", "www.ellafive.com"]);

/** Parse a public Ella person URL. Host must be ellafive.com or www.ellafive.com. */
export function parseEllaProfileUrl(raw: string): { path: string; slug: string; category: string } | null {
  const t = raw.trim();
  if (!t) return null;
  let u: URL;
  try {
    u = new URL(t);
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.replace(/\.$/, "").toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) return null;
  if (u.username || u.password) return null;
  const parts = u.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (parts.length !== 2) return null;
  const [category, slug] = parts;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  return { path: `/${category}/${slug}`, slug, category };
}
