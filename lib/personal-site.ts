// A LinkedIn page is a source, not a personal site (Jason, Dec 8, 2026).
// Wherever list data is loaded, a linkedin.com URL in the personal-site field (`url`) moves to the
// person's sources (unless an equivalent LinkedIn link is already there), and the personal site is
// cleared. So profiles never label LinkedIn "Personal site", and future weekly data follows the rule too.
import type { Person, Vertical } from "@/lib/verticals";

export function isLinkedInUrl(u: string | null | undefined): boolean {
  if (!u) return false;
  try {
    const h = new URL(u).hostname.replace(/^www\./, "").toLowerCase();
    return h === "linkedin.com" || h.endsWith(".linkedin.com");
  } catch {
    return false;
  }
}

// Compare links ignoring protocol, "www.", trailing slash and case of the host.
function linkKey(u: string): string {
  try {
    const x = new URL(u);
    const h = x.hostname.replace(/^www\./, "").toLowerCase();
    return h + x.pathname.replace(/\/+$/, "") + x.search;
  } catch {
    return u.trim().replace(/\/+$/, "");
  }
}

export function moveLinkedInToSources<T extends { url?: string | null; sources?: string[] }>(p: T): T {
  if (!isLinkedInUrl(p.url)) return p;
  const li = p.url as string;
  const sources = p.sources ?? [];
  const key = linkKey(li);
  if (!sources.some((s) => linkKey(s) === key)) p.sources = [...sources, li];
  p.url = null;
  return p;
}

export function normalizeVerticalSites(v: Vertical): Vertical {
  for (const c of v.categories) for (const p of c.people as Person[]) moveLinkedInToSources(p);
  return v;
}
