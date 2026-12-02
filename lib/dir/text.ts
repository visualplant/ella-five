// Name and link helpers shared by lookup, suggest and claim.

export function foldName(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function cleanText(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

/** A plausible person name: 3–80 chars, at least two words with letters, no URLs. */
export function isPlausibleName(s: string): boolean {
  if (s.length < 3 || s.length > 80) return false;
  if (/https?:|www\.|@|<|>/i.test(s)) return false;
  const words = s.split(/\s+/).filter((w) => /\p{L}/u.test(w));
  return words.length >= 2;
}

export function normalizeUrl(v: unknown): string | null {
  const s = cleanText(v, 300);
  if (!s) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!u.hostname.includes(".")) return null;
    if (u.username || u.password) return null;
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

// Hosts where anyone can create an account; an email or page there does not show the person owns a site.
const SHARED_HOSTS = [
  "github.com", "gist.github.com", "linkedin.com", "x.com", "twitter.com", "medium.com", "substack.com",
  "youtube.com", "instagram.com", "facebook.com", "threads.net", "bsky.app", "huggingface.co",
  "scholar.google.com", "google.com", "wikipedia.org", "wikidata.org", "notion.site", "vercel.app",
  "github.io", "netlify.app", "pages.dev", "blogspot.com", "wordpress.com", "supabase.co",
];
const FREE_MAIL = [
  "gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "msn.com", "yahoo.com", "icloud.com",
  "me.com", "mac.com", "aol.com", "proton.me", "protonmail.com", "pm.me", "gmx.com", "gmx.de", "yandex.com",
  "mail.com", "zoho.com", "fastmail.com", "hey.com", "qq.com", "163.com", "126.com",
];

const endsWithHost = (h: string, base: string) => h === base || h.endsWith(`.${base}`);

export function isSharedHost(host: string): boolean {
  return SHARED_HOSTS.some((b) => endsWithHost(host, b));
}

export function isFreeMail(domain: string): boolean {
  return FREE_MAIL.some((b) => endsWithHost(domain, b));
}

/** The email domain matches one of the person's own (non-shared) sites. */
export function emailMatchesLinks(email: string, links: string[]): string | null {
  const domain = email.split("@")[1]?.toLowerCase().replace(/^www\./, "") ?? "";
  if (!domain || isFreeMail(domain) || isSharedHost(domain)) return null;
  for (const l of links) {
    const h = hostOf(l);
    if (!h || isSharedHost(h)) continue;
    if (endsWithHost(h, domain) || endsWithHost(domain, h)) return domain;
  }
  return null;
}

export function isValidEmail(e: string): boolean {
  return /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(e);
}

export function githubLogin(url: string): string | null {
  try {
    const u = new URL(url);
    const h = u.hostname.toLowerCase().replace(/^www\./, "");
    if (h !== "github.com" && h !== "gist.github.com") return null;
    const seg = u.pathname.split("/").filter(Boolean)[0];
    return seg && /^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(seg) ? seg : null;
  } catch {
    return null;
  }
}
