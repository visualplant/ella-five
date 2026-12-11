import type { Metadata } from "next";
import { SITE, ellaLd, ELLA_ID, abs } from "@/lib/data";
import { ROOT_OG_IMAGE, breadcrumbLd } from "@/lib/seo";
import { loadChangelog, sortedChanges, calendar, stats, TYPE_LABEL } from "@/lib/changelog";
import { formatShort } from "@/lib/changelog-format";
import ChangelogView from "@/components/ChangelogView";
import ChangelogHeatmap from "@/components/ChangelogHeatmap";
import ChangelogWeeks from "@/components/ChangelogWeeks";

export const dynamic = "force-static";

const TITLE = "Release notes – Ella";
const DESCRIPTION = "Release notes for every feature and platform update of ellafive.com, newest first.";

export function generateMetadata(): Metadata {
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    openGraph: { type: "website", url: abs("/release-notes"), title: TITLE, description: DESCRIPTION, images: [ROOT_OG_IMAGE] },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
    alternates: { canonical: "/release-notes" },
  };
}

function todayPT() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function Page() {
  const c = loadChangelog();
  const s = stats(c);
  const today = todayPT();
  const weeks = calendar(c, today > (s.latest ?? today) ? today : s.latest!);
  const url = SITE + "/release-notes";
  const ld = [
    ellaLd(),
    breadcrumbLd([{ name: "Home", url: SITE + "/" }, { name: "Release notes" }]),
    { "@context": "https://schema.org", "@type": "WebPage", "@id": url + "#page", url, name: TITLE, description: DESCRIPTION, inLanguage: "en", dateModified: s.latest, publisher: { "@id": ELLA_ID }, isPartOf: { "@type": "WebSite", url: SITE + "/" } },
  ];
  const text = (
    <ol className="cl-list">
      {c.releases.map((r) => (
        <li key={r.date} className="cl-rel" id={r.date}>
          <h2><time className="cl-date" dateTime={r.date}>{formatShort(r.date)}</time></h2>
          <div className="cl-body">
            {r.highlights?.map((h, i) => (
              <div key={i} className="cl-hl">
                <h3><span className={`cl-tag cl-tag-${h.type}`}>{TYPE_LABEL[h.type]}</span> {h.title}</h3>
                <p>{h.text}</p>
              </div>
            ))}
            {r.changes?.length ? (
              <ul className="cl-minor">
                {sortedChanges(r).map((e, i) => <li key={i}><span className={`cl-tag cl-tag-${e.type}`}>{TYPE_LABEL[e.type]}</span> {e.text}</li>)}
              </ul>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
  const byDay = (
    <div className="cl-visual">
      <ChangelogHeatmap weeks={weeks} />
    </div>
  );
  const byWeek = (
    <div className="cl-visual">
      <ChangelogWeeks weeks={weeks} />
    </div>
  );
  return (
    <section className="hero wrap compact changelog">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <p className="eyebrow">Platform</p>
      <h1>Release notes</h1>
      <p className="lede">Features and platform work ship almost every day. The founder directs each update, and agents help build and ship it.</p>
      <p className="updated cl-stats">{plural(s.releases, "release", "releases")} · {plural(s.changes, "change", "changes")} · since <time className="cl-date" dateTime={s.since}>{formatShort(s.since)}</time></p>
      <ChangelogView changelog={text} byDay={byDay} byWeek={byWeek} />
    </section>
  );
}
