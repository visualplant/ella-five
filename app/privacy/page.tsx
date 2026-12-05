import type { Metadata } from "next";
import { SITE, ellaLd, ELLA_ID, abs } from "@/lib/data";
import { ROOT_OG_IMAGE, breadcrumbLd } from "@/lib/seo";
import { loadPrivacy } from "@/lib/privacy";

export const dynamic = "force-static";

export function generateMetadata(): Metadata {
  const p = loadPrivacy();
  const title = "Privacy – Ella";
  return {
    title: { absolute: title },
    description: p.description,
    openGraph: { type: "website", url: abs("/privacy"), title, description: p.description, images: [ROOT_OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description: p.description },
    alternates: { canonical: "/privacy" },
  };
}

function formatPrivacyUpdated(iso: string) {
  const date = iso.length === 10 ? `${iso}T12:00:00-08:00` : iso;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

export default function Page() {
  const p = loadPrivacy();
  const url = SITE + "/privacy";
  const ld = [
    ellaLd(),
    breadcrumbLd([{ name: "Home", url: SITE + "/" }, { name: "Privacy" }]),
    {
      "@context": "https://schema.org",
      "@type": "PrivacyPolicy",
      "@id": url + "#page",
      url,
      name: "Privacy – Ella",
      description: p.description,
      inLanguage: "en",
      publisher: { "@id": ELLA_ID },
      isPartOf: { "@type": "WebSite", url: SITE + "/" },
    },
  ];
  return (
    <section className="hero wrap compact about privacy">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <p className="eyebrow">Privacy</p>
      <h1>{p.heading}</h1>
      {p.updated && (
        <p className="updated">
          Last updated: <time dateTime={p.updated}>{formatPrivacyUpdated(p.updated)}</time>
        </p>
      )}
      <div className="about-body" dangerouslySetInnerHTML={{ __html: p.html }} />
    </section>
  );
}
