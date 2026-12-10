import Link from "next/link";
import { formatUpdated, itemListLd, SITE_URL, WEBSITE_ID, abs, ellaLd, ELLA_ID } from "@/lib/data";
import { vpath, ppath, type Vertical } from "@/lib/verticals";
import Tabs from "@/components/Tabs";
import GridHover from "@/components/GridHover";
import GitHubMark from "@/components/GitHubMark";
import CatIcon from "@/components/CatIcon";
import HeaderSubscribe from "@/components/HeaderSubscribe";
import HeaderSearch from "@/components/HeaderSearch";
import { weeks, weekLabel, archiveNeighbors } from "@/lib/weekly";
import { profilePath } from "@/lib/people";
import { breadcrumbLd } from "@/lib/seo";
import PersonNav from "@/components/PersonNav";
import LogoBack from "@/components/LogoBack";
import { archiveSentence } from "@/lib/attribution";

export default function Board({ v, week }: { v: Vertical; week?: string }) {
  const hasArchive = weeks().length > 0;
  const categories = v.categories, data = v;
  const ld = [ellaLd(), { "@context": "https://schema.org", "@type": "WebSite", "@id": WEBSITE_ID, name: `Ella – ${v.title}`, description: "Five people, five disciplines, every status sourced.", url: SITE_URL, inLanguage: "en", dateModified: data.updated, publisher: { "@id": ELLA_ID }, hasPart: categories.map((c) => ({ "@id": abs(vpath(v, c.slug)) + "#list" })) }, ...categories.map((c) => itemListLd(c, v))];
  return (
    <div className="board">
      <script dangerouslySetInnerHTML={{ __html: `if(new URLSearchParams(location.search).get("grid")==="solid")document.documentElement.setAttribute("data-grid","solid")` }} />
      {week ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([
        breadcrumbLd([{ name: "Home", url: SITE_URL }, { name: "Archive", url: abs("/archive") }, { name: weekLabel(week) }]),
        ellaLd(),
        ...categories.map((c) => itemListLd(c, v, { listUrl: abs(`/archive/${week}`), listId: abs(`/archive/${week}`) + "#" + c.slug + "-list", date: week, archived: true })),
      ]) }} /> : <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />}
      <header className="b-head">
        {week ? (
          <Link href="/" className="b-id lb-link lb-board" aria-label="Ella home">
            <LogoBack />
            <img src="/ella.webp" alt="" width="44" height="44" className="avatar" />
            <p className="b-brand">Ella 5x5 <span>– AI Talent Tracker</span></p>
          </Link>
        ) : (
          <Link href="/about" className="b-id" aria-label="Ella 5x5 – AI Talent Tracker. What’s this? About Ella">
            <img src="/ella.webp" alt="" width="44" height="44" className="avatar" />
            <h1>Ella 5x5 <span>– AI Talent Tracker</span></h1>
            <span className="b-what" aria-hidden="true">What’s this?</span>
          </Link>
        )}
        <div className="b-meta">
          <HeaderSearch variant="board" />
          {!week && <p className="b-upd">Updated <time dateTime={data.updated}>{formatUpdated(v.updated)}</time></p>}
        </div>
        <HeaderSubscribe variant="board" />
      </header>
      {week && (() => { const { prev, next } = archiveNeighbors(week); return (
        <div className="ar-banner">
          <h1 className="pv-kick">
            <Link href="/archive">Archive</Link>
            <time className="pv-mute pv-no" dateTime={week}>{weekLabel(week)}</time>
            <PersonNav prev={prev} next={next} />
          </h1>
        </div>
      ); })()}
      <Tabs items={categories.map(({ slug, name }) => ({ slug, name }))} />
      <div className="cols">
        <div className="rays" aria-hidden="true"><i className="h t" /><i className="h b" /><i className="v l" /><i className="v r" /></div>
        <div className="col rail" aria-hidden="true">
          <div className="rail-spacer" aria-hidden="true">&nbsp;</div>
          <ol>{[1, 2, 3, 4, 5].map((n) => <li key={n} data-rail={n}>{String(n).padStart(2, "0")}</li>)}</ol>
        </div>
        {categories.map((c, ci) => (
          <section key={c.slug} id={`col-${c.slug}`} className="col" aria-labelledby={`h-${c.slug}`}>
            <h2 id={`h-${c.slug}`}><Link href={vpath(v, c.slug)} className="h-link"><CatIcon slug={c.slug} />{c.name}<svg className="arr" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="butt" strokeLinejoin="miter"><path d="M1 12h20.5M13 3.5l8.5 8.5-8.5 8.5" /></svg></Link></h2>
            <ol>
              {c.people.map((p, i) => (
                <li key={p.name} id={`col-${c.slug}-${i + 1}`} data-row={i + 1} data-col={ci + 1}>
                  <span className="n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3><Link className="cell-link" href={profilePath(p.name) ?? ppath(v, c.slug, p.name)} aria-label={`${p.name}, ${p.role}, ${p.org}. ${p.short}`}>{p.name}<svg className="arr" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="butt" strokeLinejoin="miter"><path d="M1 12h20.5M13 3.5l8.5 8.5-8.5 8.5" /></svg></Link></h3>
                    {p.orgShort && <p className="vb-org">{p.orgShort}</p>}
                    {p.signal && <p className="sig">{p.signal}</p>}
                    <p className="r">{p.role}<span>{p.org}</span></p>
                    <p className="s">{p.short}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      <GridHover introOnly={!!week} />
      <footer className="b-foot">
        <p className="f-note">{week && <span className="f-cite">{archiveSentence(v, week)} </span>}Statuses come from public sources and describe roles, not availability.</p>
        <GitHubMark archive={hasArchive} />
      </footer>
    </div>
  );
}
