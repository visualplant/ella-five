// Sitemap entries for published directory people. Pure, so a node test can run it.
export type DirSitemapRow = { slug: string; updated_at?: string | null; overview_at?: string | null };

/**
 * One entry per published directory person who is not on a list (list people redirect to their list
 * profile, which is already in the sitemap). lastModified is the later of the row's updated_at and
 * overview_at; rows with no usable date fall back to `fallback`.
 */
export function directorySitemapEntries(rows: DirSitemapRow[], listedSlugs: Set<string>, fallback: Date, abs: (p: string) => string) {
  const seen = new Set<string>();
  const out: { url: string; lastModified: Date; changeFrequency: "monthly"; priority: number }[] = [];
  for (const r of rows) {
    if (!/^[a-z0-9-]{1,120}$/.test(r.slug) || seen.has(r.slug) || listedSlugs.has(r.slug)) continue;
    seen.add(r.slug);
    const times = [r.updated_at, r.overview_at].map((x) => (x ? new Date(x).getTime() : NaN)).filter((t) => Number.isFinite(t));
    out.push({ url: abs(`/people/${r.slug}`), lastModified: times.length ? new Date(Math.max(...times)) : fallback, changeFrequency: "monthly", priority: 0.3 });
  }
  return out.sort((a, b) => a.url.localeCompare(b.url));
}
