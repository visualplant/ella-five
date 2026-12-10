import Link from "next/link";
import type { Metadata } from "next";
import { SITE, ellaLd, ELLA_ID, abs } from "@/lib/data";
import { ROOT_OG_IMAGE } from "@/lib/seo";
import { SOCIALS, socialLinks } from "@/lib/socials";

const DESC = "For corrections, tips and press, write to Ella.";
const TITLE = "Contact";

export const dynamic = "force-static";
export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: "/contact" },
  openGraph: { type: "website", url: abs("/contact"), title: `${TITLE} – Ella – AI Talent Tracker`, description: DESC, images: [ROOT_OG_IMAGE] },
  twitter: { card: "summary_large_image", title: `${TITLE} – Ella – AI Talent Tracker`, description: DESC },
};

const SOCIAL_TEXT: Record<string, string> = {
  x: "X: @ellatracker",
  bluesky: "Bluesky: ellatracker.bsky.social",
  threads: "Threads: @ella5tracker",
  linkedin: "LinkedIn: Ella Tracker",
};

export default function Page() {
  const url = abs("/contact");
  const order = ["x", "bluesky", "threads", "linkedin"];
  const socials = socialLinks().filter((l) => l.key !== "email").sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  const ld = [
    ellaLd(),
    {
      "@context": "https://schema.org",
      "@type": "ContactPage",
      "@id": url + "#page",
      url,
      name: `${TITLE} – Ella – AI Talent Tracker`,
      description: DESC,
      inLanguage: "en",
      about: { "@id": ELLA_ID },
      mainEntity: { "@id": ELLA_ID },
      isPartOf: { "@type": "WebSite", url: SITE + "/" },
    },
  ];
  return (
    <section className="hero wrap compact about contact">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <p className="eyebrow">Contact</p>
      <div className="about-head">
        <img src="/ella.webp" alt="Ella, illustrated: glasses, black bob, mustard cardigan" width="72" height="72" className="avatar" />
        <h1>Contact</h1>
      </div>
      <div className="about-body">
        <p className="lede">{DESC}</p>
        <h2>Email</h2>
        <p><a href={`mailto:${SOCIALS.email}`}>{SOCIALS.email}</a></p>
        <h2>Tips</h2>
        <p>To suggest someone, <Link href="/people">look them up</Link> in the people search. A tip form appears if Ella does not have them yet, or through the Suggest this person to Ella link if they have a directory page.</p>
        <h2>Elsewhere</h2>
        <ul className="contact-socials">
          {socials.map((l) => <li key={l.key}><a href={l.href} rel="noopener me" target="_blank">{SOCIAL_TEXT[l.key] ?? l.label}</a></li>)}
        </ul>
        <Link href="/" className="back">← Back to the grid</Link>
      </div>
    </section>
  );
}
