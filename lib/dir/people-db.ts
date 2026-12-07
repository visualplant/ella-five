// Published directory people, read through the anon key and the existing published-only
// RLS (public.person / public.person_link). Database fields only: no live research, no
// search providers. Tip data (private.person_tip) is a different schema and is never read here.
import { cleanText, foldName, hostOf } from "./text";

export type DirLink = { url: string; label: string };
export type DirSection = { key: "role" | "company" | "work_history" | "education" | "other"; label: string; links: DirLink[] };
export type DirPerson = {
  slug: string;
  name: string;
  tier: string;
  roleLine: string | null;
  org: string | null;
  overview: string | null;
  sections: DirSection[];
};

const SECTION_ORDER: DirSection["key"][] = ["role", "company", "work_history", "education", "other"];
// Same labels the directory template already uses.
const SECTION_LABEL: Record<DirSection["key"], string> = {
  role: "Role",
  company: "Company",
  work_history: "Work history",
  education: "Education",
  other: "Sources",
};
const KIND_LABEL: Record<string, string> = { wikipedia: "Wikipedia", linkedin: "LinkedIn", x: "X" };

type PersonRow = {
  id: string; slug: string; full_name: string; tier: string; role_line: string | null; org: string | null;
  overview: string | null; overview_sources: unknown;
};
type LinkRow = {
  url: string; kind: string | null; section: string | null; title: string | null; publisher: string | null;
  http_status: number | null; check_error: string | null;
};

async function get<T>(path: string): Promise<T | null> {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) return null;
  try {
    const r = await fetch(`${base.replace(/\/$/, "")}/rest/v1/${path}`, {
      headers: { apikey: key, authorization: `Bearer ${key}` },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

const COLS = "id,slug,full_name,tier,role_line,org,overview,overview_sources";

function label(l: LinkRow): string {
  const k = l.kind ? KIND_LABEL[l.kind] : undefined;
  if (k) return k;
  const t = cleanText(l.publisher, 60) || cleanText(l.title, 60);
  return t || hostOf(l.url) || l.url;
}

async function build(row: PersonRow): Promise<DirPerson> {
  const links = (await get<LinkRow[]>(
    `person_link?select=url,kind,section,title,publisher,http_status,check_error&person_id=eq.${row.id}`,
  )) ?? [];
  const groups = new Map<DirSection["key"], DirLink[]>();
  const seen = new Set<string>();
  const add = (key: DirSection["key"], url: string, text: string) => {
    if (!/^https?:\/\//i.test(url) || seen.has(url)) return;
    seen.add(url);
    groups.set(key, [...(groups.get(key) ?? []), { url, label: text }]);
  };
  for (const l of links) {
    // Skip only links that are gone; 401, 403 and 429 are sites blocking checkers, not dead links.
    if (l.http_status === 404 || l.http_status === 410) continue;
    const key = SECTION_ORDER.includes(l.section as DirSection["key"]) ? (l.section as DirSection["key"]) : "other";
    add(key, l.url, label(l));
  }
  if (Array.isArray(row.overview_sources)) {
    for (const u of row.overview_sources) if (typeof u === "string") add("other", u, hostOf(u) || u);
  }
  const sections = SECTION_ORDER.filter((k) => groups.get(k)?.length).map((k) => ({ key: k, label: SECTION_LABEL[k], links: groups.get(k)! }));
  return {
    slug: row.slug,
    name: row.full_name,
    tier: row.tier,
    roleLine: row.role_line,
    org: row.org,
    overview: cleanText(row.overview, 2000) || null,
    sections,
  };
}

/** A published directory-only person by slug. Pending, hidden and suppressed rows are invisible to anon. */
export async function publishedDirectoryPerson(slug: string): Promise<DirPerson | null> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const rows = await get<PersonRow[]>(`person?select=${COLS}&slug=eq.${slug}&status=eq.published&tier=eq.directory&limit=1`);
  return rows?.[0] ? build(rows[0]) : null;
}

/** The slug of a published directory-only person whose name matches exactly (accents, case, punctuation ignored). */
export async function publishedDirectorySlugByName(name: string): Promise<string | null> {
  const first = foldName(name).split(" ")[0];
  if (!first || first.length < 2 || !/^[a-z0-9]+$/.test(first)) return null;
  const rows = await get<{ slug: string; full_name: string }[]>(
    `person?select=slug,full_name&status=eq.published&tier=eq.directory&full_name=ilike.${encodeURIComponent(first + "*")}&limit=50`,
  );
  const folded = foldName(name);
  return rows?.find((r) => foldName(r.full_name) === folded)?.slug ?? null;
}

/**
 * Every published directory-only person, name and role only, for the header search. Read through the
 * anon key and the published-only RLS, like the directory pages. Cached for a minute; a failed read
 * gives an empty list (search then falls back to the lists) and is never cached.
 */
export async function publishedDirectoryIndex(): Promise<{ slug: string; full_name: string; role_line: string | null; org: string | null }[]> {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) return [];
  try {
    const r = await fetch(
      `${base.replace(/\/$/, "")}/rest/v1/person?select=slug,full_name,role_line,org&status=eq.published&tier=eq.directory&order=full_name&limit=2000`,
      { headers: { apikey: key, authorization: `Bearer ${key}` }, next: { revalidate: 60 }, signal: AbortSignal.timeout(4000) },
    );
    return r.ok ? ((await r.json()) as { slug: string; full_name: string; role_line: string | null; org: string | null }[]) : [];
  } catch {
    return [];
  }
}

/**
 * Slug and last-change dates of every published directory-only person, for the sitemap. Read through the
 * anon key and the published-only RLS; names, emails and tips are never selected. A failed read gives an
 * empty list (the sitemap then simply has no directory URLs until the next revalidation).
 */
export async function publishedDirectorySitemapRows(): Promise<{ slug: string; updated_at: string | null; overview_at: string | null }[]> {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) return [];
  try {
    const r = await fetch(
      `${base.replace(/\/$/, "")}/rest/v1/person?select=slug,updated_at,overview_at&status=eq.published&tier=eq.directory&order=slug&limit=5000`,
      { headers: { apikey: key, authorization: `Bearer ${key}` }, cache: "no-store", signal: AbortSignal.timeout(6000) },
    );
    return r.ok ? ((await r.json()) as { slug: string; updated_at: string | null; overview_at: string | null }[]) : [];
  } catch {
    return [];
  }
}
