import type { Metadata } from "next";
import { SITE, ellaLd, ELLA_ID, abs } from "@/lib/data";
import { ROOT_OG_IMAGE, breadcrumbLd } from "@/lib/seo";
import { loadChangelog, sortedChanges, calendar, stats, formatDay, TYPE_LABEL, CHANGE_TYPES, type WeekCol } from "@/lib/changelog";
import { formatShort } from "@/lib/changelog-format";
import ChangelogView from "@/components/ChangelogView";
import ChangelogHeatmap from "@/components/ChangelogHeatmap";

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

function WeekBars({ weeks }: { weeks: WeekCol[] }) {
  const max = Math.max(1, ...weeks.map((w) => w.total));
  const n = Math.max(weeks.length, 1);
  const H = 160, B = 28, Tp = 22, PAD = 36, SLOT = 100, BAR = 58;
  const width = PAD * 2 + n * SLOT;
  const height = H + B + Tp;
  return (
    <div className="cl-week">
      <svg className="cl-bars" viewBox={`0 0 ${width} ${height}`} style={{ aspectRatio: `${width} / ${height}` }} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        {weeks.map((wk, i) => {
          const x = PAD + i * SLOT + (SLOT - BAR) / 2;
          let y = Tp + H;
          return (
            <g key={wk.start}>
              {CHANGE_TYPES.map((t) => {
                const hh = (wk.byType[t] / max) * H;
                y -= hh;
                return hh > 0 && <rect key={t} x={x} y={y} width={BAR} height={hh} className={`cl-t-${t}`} />;
              })}
              <text x={x + BAR / 2} y={Tp + H - (wk.total / max) * H - 6} textAnchor="middle" className="cl-num">{wk.total || ""}</text>
              <text x={x + BAR / 2} y={Tp + H + 18} textAnchor="middle" className="cl-ax">{formatDay(wk.start, { month: "short", day: "numeric" })}</text>
            </g>
          );
        })}
      </svg>
      <ul className="cl-legend" aria-hidden="true">
        {CHANGE_TYPES.map((t) => <li key={t}><span className={`cl-sw cl-t-${t}`} />{TYPE_LABEL[t]}</li>)}
      </ul>
      <table className="sr-only">
        <caption>Changes per week</caption>
        <thead><tr><th scope="col">Week of</th><th scope="col">Total</th>{CHANGE_TYPES.map((t) => <th key={t} scope="col">{TYPE_LABEL[t]}</th>)}</tr></thead>
        <tbody>{weeks.map((wk) => <tr key={wk.start}><th scope="row">{formatDay(wk.start)}</th><td>{wk.total}</td>{CHANGE_TYPES.map((t) => <td key={t}>{wk.byType[t]}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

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
      <WeekBars weeks={weeks} />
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
