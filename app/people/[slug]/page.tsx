import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import ShareButton from "@/components/ShareButton";
import { abs, ellaLd, ELLA_ID } from "@/lib/data";
import { people } from "@/lib/people";
import { loadRising } from "@/lib/rising";
import { risingOnlyPerson } from "@/lib/rising-profile";
import RisingProfileView from "@/components/RisingProfileView";
import { publishedDirectoryPerson } from "@/lib/dir/people-db";
import { directoryPersonCtas, isListedOrRising } from "@/lib/search-query";
import { directorySnippet } from "@/lib/snippets";
import ProfileSubscribe from "@/components/ProfileSubscribe";
import { directoryShareAlt } from "@/lib/dir/share-card";
import { ogSize } from "@/lib/og";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ slug: string }> };

// Published directory pages are indexable and in the sitemap. Anything else (missing, pending, hidden,
// suppressed) is not public, so it stays noindex.
const NOINDEX = { index: false, follow: false } as const;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  // Rising Stars only (no top-five profile): plain, factual metadata, indexable like other person pages.
  const rising = risingOnlyPerson(slug);
  if (rising) {
    const t = `${rising.name} – Ella`;
    const description = `${rising.role}, ${rising.org}. ${rising.short}`;
    return {
      title: { absolute: t },
      description,
      alternates: { canonical: `/people/${rising.slug}` },
      openGraph: {
        type: "profile", url: abs(`/people/${rising.slug}`), siteName: "Ella", title: t, description: rising.short,
        images: [{ url: `/people/${rising.slug}/opengraph-image`, ...ogSize, type: "image/png", alt: `${rising.name}, Rising Stars` }],
      },
      twitter: { card: "summary_large_image", title: t, description: rising.short },
    };
  }
  const person = await publishedDirectoryPerson(slug);
  if (!person) return { title: { absolute: "Ella" }, robots: NOINDEX };
  // A published directory person is indexable (no robots meta, so the default index, follow applies).
  const snip = directorySnippet(person);
  return {
    title: { absolute: snip.title },
    description: snip.description,
    alternates: { canonical: `/people/${person.slug}` },
    openGraph: {
      type: "profile", url: abs(`/people/${person.slug}`), siteName: "Ella", title: snip.title, description: snip.description,
      // The record-style share card from this route's opengraph-image file, with a per-person alt.
      images: [{ url: `/people/${person.slug}/opengraph-image`, ...ogSize, type: "image/png", alt: directoryShareAlt(person.name, person.roleLine, person.org) }],
    },
    twitter: { card: "summary_large_image", title: snip.title, description: snip.description },
  };
}

function Arr() {
  return (
    <svg className="pv-arr" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
      <path d="M1.5 22.5 22 2M10 1.5h12.5V14" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default async function Page({ params }: P) {
  const { slug } = await params;
  // Someone on Ella's lists has their list profile, not this template.
  const listed = people().get(slug);
  if (listed) permanentRedirect(`/${listed.home}/${listed.slug}`);
  // On Rising Stars but not on a top-five list: the Rising Stars profile.
  const rising = risingOnlyPerson(slug);
  if (rising) return <RisingProfileView p={rising} />;
  const person = await publishedDirectoryPerson(slug);
  if (!person) notFound();
  const role = [person.roleLine, person.org].filter(Boolean).join(" · ");
  // These two links are only for people who have never been on a list or Rising Stars.
  const showCtas = !isListedOrRising(person.slug, person.name, people(), loadRising().people);
  const ctas = showCtas ? directoryPersonCtas(person.name) : null;
  // Structured data only reaches this point for published (indexable) records; everything else 404s above.
  // Only public fields: name, role, org, overview and the public links shown on the page.
  const pageUrl = abs(`/people/${person.slug}`);
  const links = [...new Set(person.sections.flatMap((s) => s.links.map((l) => l.url)).filter((u) => /^https?:\/\//.test(u)))];
  const ld = [{
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: pageUrl,
    publisher: { "@id": ELLA_ID },
    isPartOf: { "@type": "CollectionPage", name: "Ella Directory", url: abs("/people") },
    mainEntity: {
      "@type": "Person",
      "@id": pageUrl + "#person",
      name: person.name,
      ...(person.roleLine ? { jobTitle: person.roleLine } : {}),
      ...(person.org ? { worksFor: { "@type": "Organization", name: person.org } } : {}),
      ...(person.overview ? { description: person.overview } : {}),
      ...(links.length ? { subjectOf: links.map((url) => ({ "@type": "CreativeWork", url })) } : {}),
    },
  }, ellaLd()];
  return (
    <div className="pv-wrap wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <article className="pv pv-dir pv-dir-lite">
        <div className="pv-share-top">
          <ShareButton url={abs(`/people/${person.slug}`)} title={`${person.name} – Ella`} />
        </div>
        <div className="pv-dir-main">
          <h1 className="pv-name">{person.name}</h1>
          {role ? <p className="pv-role">{role}</p> : null}
          {person.overview ? <p className="pv-overview">{person.overview}</p> : null}
          {person.sections.length ? (
            <div className="pv-dir-ella">
              <div className="pv-sources">
                {person.sections.map((s) => (
                  <section key={s.key} className="pv-sec">
                    <h2>{s.label}</h2>
                    <ul className="pv-links">
                      {s.links.map((l) => (
                        <li key={l.url}>
                          <a href={l.url} target="_blank" rel="noopener nofollow">{l.label}<Arr /></a>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          ) : null}
          {ctas ? (
            <div className="pv-dir-cta">
              <p><Link href={ctas.suggestHref}>Suggest this person to Ella</Link></p>
              <p><Link href={ctas.claimHref}>Is this you? Activate yourself in the Directory.</Link></p>
            </div>
          ) : null}
          <ProfileSubscribe />
        </div>
      </article>
      <nav className="pv-back">
        <Link href="/">← Home</Link>
      </nav>
    </div>
  );
}
