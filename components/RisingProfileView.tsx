import Link from "next/link";
import CatIcon from "@/components/CatIcon";
import ShareButton from "@/components/ShareButton";
import ProfileSubscribe from "@/components/ProfileSubscribe";
import { abs, categories, host, formatUpdated, ellaLd, ELLA_ID, SITE_URL } from "@/lib/data";
import { groupSources } from "@/lib/sources";
import { listAppearancesFor } from "@/lib/appearances";
import { breadcrumbLd } from "@/lib/seo";
import { loadRising, type RisingPerson } from "@/lib/rising";
import { risingProfileHref } from "@/lib/rising-profile";

// Profile for someone who is on Rising Stars only. Same layout as a list profile (components/PersonView.tsx),
// with the Rising Stars label in the header. No visibility detail, no "why chosen", no badge or poster.
function Arr() { return <svg className="pv-arr" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke"><path d="M1.5 22.5 22 2M10 1.5h12.5V14" vectorEffect="non-scaling-stroke" /></svg>; }
function Ext({ href, children }: { href: string; children: React.ReactNode }) { return <a href={href} target="_blank" rel="noopener nofollow">{children}<Arr /></a>; }
type Row = { label: string; value: React.ReactNode; heading?: boolean };
const Fields = ({ rows }: { rows: Row[] }) => (
  <div className="pv-facts">
    {rows.map((row) => (
      <div key={row.label}>
        {row.heading ? <h2>{row.label}</h2> : <p className="pv-dt">{row.label}</p>}
        <div className="pv-dd">{row.value}</div>
      </div>
    ))}
  </div>
);

export default function RisingProfileView({ p }: { p: RisingPerson }) {
  const r = loadRising();
  const catName = categories.find((c) => c.slug === p.category)?.name ?? p.category;
  const path = `/people/${p.slug}`;
  const appearances = listAppearancesFor(p.slug);
  const appeared = appearances.length ? (
    <span className="pv-list">
      {appearances.map((a) => <Link key={`${a.listSlug}-${a.date}`} href={a.href}><time dateTime={a.date}>{a.label}</time></Link>)}
    </span>
  ) : null;
  const sources = (
    <ol className="pv-links">
      {groupSources(p.sources).map((g) => (
        <li key={g.key}>
          <Ext href={g.href}>{g.label}</Ext>
          {g.children.length > 0 && (
            <ul className="pv-sublinks">
              {g.children.map((ch) => (
                <li key={ch.href}><span className="pv-sub-dash" aria-hidden="true">- </span><Ext href={ch.href}>{ch.label}</Ext></li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
  const signal = p.tag || p.status ? <>{p.tag && <span className="pv-tag">{p.tag}</span>}{p.status}</> : null;
  const lead: Row[] = [{ label: "Known for", value: p.short }];
  const rest: Row[] = [{ label: "Role", value: <>{p.role}<span className="pv-mute">, {p.org}</span></>, heading: true }];
  if (signal) rest.push({ label: "Signal", value: signal });
  if (p.url) rest.push({ label: "Personal site", value: <Ext href={p.url}>{host(p.url)}</Ext> });
  if (appeared) rest.push({ label: "Appeared in", value: appeared, heading: true });
  rest.push({ label: "Sources", value: sources, heading: true }, { label: "Last checked", value: <time dateTime={r.updated}>{formatUpdated(r.updated)}</time> });

  const others = r.people.filter((q) => q.category === p.category && q.slug !== p.slug);
  const sameAs = [...new Set([...(p.url ? [p.url] : []), ...p.sources])].filter((u) => /^https?:\/\//.test(u));
  const ld = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: abs(path),
    publisher: { "@id": ELLA_ID },
    ...(p.added ? { dateCreated: p.added } : {}),
    ...(r.updated ? { dateModified: r.updated } : {}),
    mainEntity: {
      "@type": "Person",
      "@id": abs(path) + "#person",
      name: p.name,
      jobTitle: p.role,
      worksFor: { "@type": "Organization", name: p.org },
      description: p.short,
      ...(p.url ? { url: p.url } : {}),
      ...(sameAs.length ? { sameAs } : {}),
    },
  };
  const crumbs = breadcrumbLd([{ name: "Home", url: SITE_URL }, { name: "Rising Stars", url: abs("/rising-stars") }, { name: p.name }]);

  return (
    <div className="pv-wrap wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([ld, crumbs, ellaLd()]).replace(/</g, "\\u003c") }} />
      <article className="pv">
        <div className="pv-share-top"><ShareButton url={abs(path)} title={`${p.name} – Ella`} /></div>
        <div className="pv-main">
          <p className="pv-kick">
            <Link href="/rising-stars" className="pv-cat pv-rs-label">RISING STARS</Link>
            <span className="pv-cat pv-rs-cat"><CatIcon slug={p.category} />{catName}</span>
          </p>
          <h1 className="pv-name">{p.name}</h1>
        </div>
        <div className="pv-side">
          <Fields rows={lead} />
          <Fields rows={rest} />
        </div>
      </article>
      {others.length > 0 && (
        <aside className="pv-more" aria-label="Related">
          <div className="pv-more-block">
            <h2>{`More Rising Stars in ${catName}`}</h2>
            <ul>
              {others.map((q) => (
                <li key={q.slug}>
                  <Link href={risingProfileHref(q.slug)}>{q.name}</Link>
                  <span className="pv-more-meta">, {q.role}, {q.org}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      )}
      <ProfileSubscribe />
      <nav className="pv-back"><Link href="/rising-stars">← Rising Stars</Link></nav>
    </div>
  );
}
