// Ownership checks for claimed profiles. A claim is verified when its random
// token appears on a site or GitHub account the person listed, or when they
// open an emailed link sent to an address on their own domain.
import { safeFetchText } from "./safe-fetch";
import { githubLogin, hostOf, isSharedHost } from "./text";

export const META_NAME = "ella-verification";
export const WELL_KNOWN_PATH = "/.well-known/ella-verification.txt";

export type CheckResult =
  | { ok: true; method: "site"; url: string }
  | { ok: true; method: "github"; login: string; url: string }
  | { ok: false; tried: string[] };

const contains = (text: string, token: string) => text.includes(token);

/** Own-site check: the exact page they listed, its homepage, or the well-known file. */
async function checkSite(link: string, token: string, tried: string[]): Promise<string | null> {
  const u = new URL(link);
  const candidates = Array.from(new Set([
    `${u.origin}${WELL_KNOWN_PATH}`,
    `${u.origin}/`,
    link,
  ]));
  for (const c of candidates) {
    tried.push(c);
    const page = await safeFetchText(c);
    if (page && page.status === 200 && contains(page.text, token)) return c;
  }
  return null;
}

async function gh(path: string): Promise<unknown | null> {
  const page = await safeFetchText(`https://api.github.com${path}`, "application/vnd.github+json");
  if (!page || page.status !== 200) return null;
  try {
    return JSON.parse(page.text);
  } catch {
    return null;
  }
}

/** GitHub check: profile bio, the profile README repo, or a recent public gist. */
async function checkGithub(login: string, token: string, tried: string[]): Promise<string | null> {
  tried.push(`github:${login}`);
  const user = (await gh(`/users/${login}`)) as { bio?: string | null; login?: string } | null;
  if (user?.bio && contains(user.bio, token)) return `https://github.com/${login}`;
  const readme = await safeFetchText(`https://raw.githubusercontent.com/${login}/${login}/HEAD/README.md`, "text/plain");
  if (readme && readme.status === 200 && contains(readme.text, token)) return `https://github.com/${login}/${login}`;
  const gists = (await gh(`/users/${login}/gists?per_page=10`)) as
    | { html_url?: string; description?: string | null; files?: Record<string, { raw_url?: string; size?: number }> }[]
    | null;
  if (Array.isArray(gists)) {
    let fetched = 0;
    for (const g of gists) {
      if (g.description && contains(g.description, token)) return g.html_url || `https://gist.github.com/${login}`;
      for (const f of Object.values(g.files ?? {})) {
        if (!f.raw_url || (f.size ?? 0) > 20_000 || fetched >= 6) continue;
        fetched++;
        const raw = await safeFetchText(f.raw_url, "text/plain");
        if (raw && raw.status === 200 && contains(raw.text, token)) return g.html_url || `https://gist.github.com/${login}`;
      }
    }
  }
  return null;
}

export async function checkClaimLinks(links: string[], token: string): Promise<CheckResult> {
  const tried: string[] = [];
  const logins = new Set<string>();
  for (const l of links.slice(0, 5)) {
    const login = githubLogin(l);
    if (login) {
      logins.add(login.toLowerCase());
      continue;
    }
    const h = hostOf(l);
    if (!h || isSharedHost(h)) continue;
    const hit = await checkSite(l, token, tried);
    if (hit) return { ok: true, method: "site", url: hit };
  }
  for (const login of logins) {
    const hit = await checkGithub(login, token, tried);
    if (hit) return { ok: true, method: "github", login, url: hit };
  }
  return { ok: false, tried };
}
