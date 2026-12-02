// Parse and match a removal-form reference: a featured profile URL, a Directory
// lookup URL, or the GitHub or LinkedIn account used to claim a listing.
import { foldName, githubLogin, hostOf } from "./dir/text";

export type ClaimMatch = {
  id: string;
  full_name: string;
  status: string;
  auth_provider: "github" | "linkedin_oidc" | null;
  auth_login: string | null;
  links: string[];
  site_verified_url: string | null;
  removal_requested_at?: string | null;
};

const ELLA_HOSTS = new Set(["ellafive.com", "www.ellafive.com"]);

function asUrl(raw: string): URL | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (u.username || u.password) return null;
    return u;
  } catch {
    return null;
  }
}

function host(u: URL): string {
  return u.hostname.replace(/\.$/, "").toLowerCase();
}

function isEllaHost(h: string): boolean {
  return ELLA_HOSTS.has(h) || h.endsWith(".vercel.app");
}

/** A Directory page on this site: /people?q=Name */
export function parseDirectoryLookupUrl(raw: string): { name: string } | null {
  const u = asUrl(raw);
  if (!u || !isEllaHost(host(u))) return null;
  const parts = u.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (parts.length !== 1 || parts[0] !== "people") return null;
  const q = (u.searchParams.get("q") || "").trim();
  return q.length >= 3 ? { name: q } : null;
}

export function linkedinHandle(url: string): string | null {
  try {
    const u = new URL(url);
    if (hostOf(url) !== "linkedin.com") return null;
    const parts = u.pathname.split("/").filter(Boolean);
    if ((parts[0] !== "in" && parts[0] !== "pub") || !parts[1]) return null;
    return parts[1].replace(/\/+$/, "").toLowerCase();
  } catch {
    return null;
  }
}

/** A GitHub or LinkedIn profile URL (the account used to claim, or a listed link). */
export function parseClaimAccountUrl(raw: string): { kind: "github"; login: string } | { kind: "linkedin"; handle: string } | null {
  const gh = githubLogin(raw);
  if (gh) return { kind: "github", login: gh.toLowerCase() };
  const li = linkedinHandle(raw);
  if (li) return { kind: "linkedin", handle: li };
  return null;
}

/** The form's reference field is usable as a Directory listing pointer (client-side shape check). */
export function isDirectoryRef(raw: string): boolean {
  return Boolean(parseDirectoryLookupUrl(raw) || parseClaimAccountUrl(raw));
}

function linkKey(url: string): string {
  try {
    const u = new URL(url);
    const h = u.hostname.toLowerCase().replace(/^www\./, "");
    const path = u.pathname.replace(/\/+$/, "").toLowerCase() || "/";
    return `${h}${path}`;
  } catch {
    return "";
  }
}

function claimKeys(c: ClaimMatch): Set<string> {
  const keys = new Set<string>();
  for (const l of [c.site_verified_url, ...(c.links ?? [])]) {
    if (l) {
      const k = linkKey(l);
      if (k) keys.add(k);
      const gh = githubLogin(l);
      if (gh) keys.add(`gh:${gh.toLowerCase()}`);
      const li = linkedinHandle(l);
      if (li) keys.add(`li:${li}`);
    }
  }
  if (c.auth_provider === "github" && c.auth_login) keys.add(`gh:${c.auth_login.toLowerCase()}`);
  return keys;
}

export function claimMatchesAccount(c: ClaimMatch, raw: string): boolean {
  const acc = parseClaimAccountUrl(raw);
  if (!acc) {
    const k = linkKey(raw);
    return Boolean(k && claimKeys(c).has(k));
  }
  const keys = claimKeys(c);
  return acc.kind === "github" ? keys.has(`gh:${acc.login}`) : keys.has(`li:${acc.handle}`);
}

/**
 * Pick the Directory claim this request refers to. Name must match.
 * A /people?q= URL is enough when exactly one open claim uses that name;
 * otherwise the GitHub or LinkedIn account (or a listed link) is required.
 */
export function matchDirectoryClaim(name: string, ref: string, claims: ClaimMatch[]): ClaimMatch | "ambiguous" | null {
  const named = claims.filter((c) => foldName(c.full_name) === foldName(name));
  if (!named.length) return null;
  const lookup = parseDirectoryLookupUrl(ref);
  if (lookup) {
    if (foldName(lookup.name) !== foldName(name)) return null;
    return named.length === 1 ? named[0] : "ambiguous";
  }
  if (parseClaimAccountUrl(ref) || /^https?:\/\//i.test(ref.trim())) {
    const hits = named.filter((c) => claimMatchesAccount(c, ref));
    if (hits.length === 1) return hits[0];
    if (hits.length > 1) return "ambiguous";
    return null;
  }
  return null;
}
