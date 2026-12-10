import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import PeopleNotFound from "@/components/PeopleNotFound";
import { categories } from "@/lib/data";
import { directoryLookup, vettedHits, type DirectoryLookup, type VettedHit } from "@/lib/dir/lookup";
import { publishedDirectorySlugByName } from "@/lib/dir/people-db";
import { cleanText, foldName, hostOf } from "@/lib/dir/text";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "People",
  description: "Look up someone on Ella's lists.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/people" },
};

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles" });

function Hits({ hits }: { hits: VettedHit[] }) {
  return (
    <ul className="dir-hits">
      {hits.map((h) => (
        <li key={h.id}>
          <Link href={h.href}>{h.name}</Link>
          <span>{h.secondary}</span>
        </li>
      ))}
    </ul>
  );
}

function Main({ r, tipped }: { r: DirectoryLookup; tipped: string }) {
  const m = r.main;
  const claimLink = `/claim?name=${encodeURIComponent(r.query)}`;
  if (m.kind === "vetted") {
    return (
      <>
        <h2 className="dir-h2">On Ella's lists</h2>
        <Hits hits={r.exact} />
      </>
    );
  }
  if (m.kind === "claim") {
    const c = m.claim;
    const via = c.auth_provider === "github" ? `GitHub${c.auth_login ? ` as @${c.auth_login}` : ""}` : "LinkedIn";
    return (
      <article className="dir-card">
        <p className="dir-tier">Directory</p>
        <h2>{c.full_name}</h2>
        {(c.role || c.org) && <p className="dir-role">{[c.role, c.org].filter(Boolean).join(" · ")}</p>}
        {c.bio && <p className="dir-quote">{c.bio}</p>}
        {c.links.length > 0 && (
          <ul className="dir-links">{c.links.map((l) => <li key={l}><a href={l} rel="nofollow noopener" target="_blank">{hostOf(l)}</a></li>)}</ul>
        )}
        <p className="dir-fine">In their own words. Signed in with {via}{c.site_verified_url ? `, and linked from ${hostOf(c.site_verified_url)}` : ""}. Not on Ella's lists.</p>
      </article>
    );
  }
  if (m.kind === "structured") {
    const c = m.card;
    // The heading above is the Wikidata label; the title sits right under it, then the credited summary.
    const suggestLink = `/people?${new URLSearchParams({ q: c.name, suggest: "1" }).toString()}`;
    return (
      <article className="dir-card dir-card-wiki">
        {c.headline && <p className="dir-role">{c.headline}</p>}
        {c.summary && (
          <blockquote className="dir-quote">
            {c.summary}
            <cite>Wikipedia</cite>
          </blockquote>
        )}
        {c.roles.length > 0 ? (
          <ul className="dir-facts">
            {c.roles.map((x) => (
              <li key={x.org + x.since}>
                {[x.title, x.org].filter(Boolean).join(", ")}
                {x.since ? <span> · since {x.since}</span> : null}
              </li>
            ))}
          </ul>
        ) : c.lastRole ? (
          <ul className="dir-facts">
            <li>
              Earlier: {[c.lastRole.title, c.lastRole.org].filter(Boolean).join(", ")}
              {c.lastRole.from || c.lastRole.to ? <span> · {[c.lastRole.from, c.lastRole.to].filter(Boolean).join(" to ")}</span> : null}
            </li>
          </ul>
        ) : null}
        {c.links.length > 0 && (
          <ul className="dir-links">{c.links.map((l) => <li key={l.url}><a href={l.url} rel="nofollow noopener" target="_blank">{l.label}</a></li>)}</ul>
        )}
        <p className="dir-fine"><Link href={suggestLink}>Suggest this person to Ella</Link></p>
        <p className="dir-fine"><Link href={claimLink}>Is this you? Activate yourself in the Directory.</Link></p>
      </article>
    );
  }
  return <PeopleNotFound query={r.query} tipped={tipped} categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} />;
}

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; tipped?: string; suggest?: string }> }) {
  const sp = await searchParams;
  const q = cleanText(sp.q, 100);
  const tipped = cleanText(sp.tipped, 80);
  // An exact list match goes to its list profile, and a published directory-only person goes to the
  // database-only template. `suggest=1` skips the directory redirect so the existing tip form can
  // open for someone already in the directory. List matches still redirect first.
  if (!tipped && q.length >= 3) {
    const folded = foldName(q);
    const listed = vettedHits(q).find((h) => foldName(h.name) === folded);
    if (listed) redirect(listed.href);
    if (sp.suggest !== "1") {
      const slug = await publishedDirectorySlugByName(q);
      if (slug) redirect(`/people/${slug}`);
    }
  }
  // After email confirmation the H1 is the confirmed tip's name, not the original search.
  // Skip lookup so a vetted or structured hit cannot replace the thank-you.
  const r: DirectoryLookup | null = tipped
    ? { query: tipped, exact: [], related: [], main: { kind: "none", reason: "tipped" } }
    : q.length >= 3 ? await directoryLookup(q, { suggest: sp.suggest === "1" }) : null;
  return (
    <section className="hero wrap compact dir">
      {/* The not-found view renders its own PEOPLE overline and h1, so "Send another tip" can hide them. */}
      {r?.main.kind !== "none" && (
        <>
          <p className="eyebrow">People</p>
          <h1>{r ? (r.main.kind === "structured" ? r.main.card.name : r.query) : "Find someone"}</h1>
        </>
      )}
      {r?.main.kind !== "none" && r?.main.kind !== "structured" && (
        <form action="/people" className="sub-row dir-search" role="search">
          <input type="search" name="q" defaultValue={q} placeholder="Search people…" aria-label="Search people" minLength={3} maxLength={100} />
          <button type="submit">Search</button>
        </form>
      )}
      {!r && <p className="lede small">Everyone Ella has put on a list, her Rising Stars and the most prominent people in AI.</p>}
      {r && <Main r={r} tipped={tipped} />}
      {r && r.related.length > 0 && (
        <>
          <h2 className="dir-h2">Mentioned on Ella's lists</h2>
          <Hits hits={r.related} />
        </>
      )}
    </section>
  );
}
