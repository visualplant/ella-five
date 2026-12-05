// Privacy policy page and right-to-be-forgotten form helpers.
import fs from "fs";
import path from "path";
import { marked } from "marked";
import { people } from "@/lib/people";
import { parseEllaProfileUrl } from "@/lib/privacy-url";
import { isDirectoryRef, matchDirectoryClaim, parseDirectoryLookupUrl } from "@/lib/privacy-ref";
import { dbConfigured } from "@/lib/dir/db";
import { listClaimsByName } from "@/lib/dir/claims";

const FILE = path.join(process.cwd(), "content", "privacy.md");

export type PrivacyPage = {
  title: string;
  description: string;
  heading: string;
  html: string;
  updated?: string;
};

export type EllaProfileRef = {
  path: string;
  homePath: string;
  slug: string;
  category: string;
  name: string;
};

export function loadPrivacy(): PrivacyPage {
  let src = fs.readFileSync(FILE, "utf8").replace(/<!--[\s\S]*?-->/g, "").trim();
  const meta: Record<string, string> = {};
  const fm = src.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  if (fm) {
    for (const line of fm[1].split("\n")) {
      const m = line.match(/^\s*([\w-]+)\s*:\s*(.*)$/);
      if (m) meta[m[1].toLowerCase()] = m[2].trim().replace(/^["']|["']$/g, "");
    }
    src = src.slice(fm[0].length);
  }
  let heading = "Privacy";
  src = src.replace(/^#\s+(.+)$/m, (_, h) => {
    heading = h.trim();
    return "";
  });
  let html = marked.parse(src.trim(), { async: false, gfm: true }) as string;
  html = html
    .replace("<p>", '<p class="lede">')
    .replace(/<a href="(https?:)/g, '<a rel="noopener" href="$1')
    .replace(/\[EFFECTIVE DATE\]/g, '<mark class="privacy-placeholder">[EFFECTIVE DATE]</mark>');
  return {
    title: meta.title || "Privacy",
    description: meta.description || "",
    heading,
    html,
    updated: meta.updated || undefined,
  };
}

export { parseEllaProfileUrl } from "@/lib/privacy-url";

/** A parsed URL that matches an existing person profile (any category they have appeared in). */
export function resolveEllaProfile(raw: string): EllaProfileRef | null {
  const parsed = parseEllaProfileUrl(raw);
  if (!parsed) return null;
  const e = people().get(parsed.slug);
  if (!e || !e.cats.includes(parsed.category)) return null;
  return { path: parsed.path, homePath: `/${e.home}/${e.slug}`, slug: e.slug, category: parsed.category, name: e.p.name };
}

export function profilePaths(): string[] {
  return [...people().values()].flatMap((e) => e.cats.map((cat) => `/${cat}/${e.slug}`));
}

export type RemovalTarget =
  | { kind: "featured"; name: string; path: string; homePath: string }
  | {
      kind: "directory";
      name: string;
      id: string;
      status: string;
      provider: "github" | "linkedin_oidc" | null;
      login: string | null;
    };

const FEATURED_HINT = "Use a full Ella profile URL for someone on the site, starting with https://ellafive.com/.";
const LISTING_HINT = "Use a full Ella profile URL, a Directory page on this site, or the GitHub or LinkedIn link from the listing.";

/** Resolve a featured profile URL or a Directory listing reference. */
export async function resolveRemoval(name: string, ref: string): Promise<RemovalTarget | { error: string }> {
  const featured = resolveEllaProfile(ref);
  if (featured) return { kind: "featured", name: featured.name, path: featured.path, homePath: featured.homePath };
  if (parseEllaProfileUrl(ref)) return { error: FEATURED_HINT };

  if (!isDirectoryRef(ref)) return { error: LISTING_HINT };
  if (!dbConfigured()) return { error: "I couldn’t look that listing up just now. Please email ella@ellafive.com." };

  const lookup = parseDirectoryLookupUrl(ref);
  let claims;
  try {
    claims = await listClaimsByName(name);
    if (lookup && !claims.length) claims = await listClaimsByName(lookup.name);
  } catch {
    return { error: "I couldn’t look that listing up just now. Please email ella@ellafive.com." };
  }
  const hit = matchDirectoryClaim(name, ref, claims);
  if (hit === "ambiguous") {
    return { error: "More than one listing matches that name. Add the GitHub or LinkedIn link from the listing." };
  }
  if (!hit) return { error: "I couldn’t find that Directory listing." };
  return {
    kind: "directory",
    name: hit.full_name,
    id: hit.id,
    status: hit.status,
    provider: hit.auth_provider,
    login: hit.auth_login,
  };
}
