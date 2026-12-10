import type { Metadata } from "next";
import Link from "next/link";
import ClaimProfile from "@/components/ClaimProfile";
import { DEMO_LINKS, parseDemo } from "@/lib/dir/claim-demo";
import { cleanText } from "@/lib/dir/text";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Claim your profile",
  description: "Add a self-described Directory listing.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/claim" },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ name?: string; demo?: string }> }) {
  const sp = await searchParams;
  const name = cleanText(sp.name, 80);
  const demoKey = parseDemo(sp.demo);
  return (
    <section className="hero wrap compact dir">
      <p className="eyebrow">Claim your profile</p>
      <h1>Activate yourself in the Directory</h1>
      <p className="lede small">Sign in with GitHub or LinkedIn to show it's you, then describe your work in your own words. Ella reviews every submission. A directory activation is not a place on the 5x5.</p>
      {demoKey && (
        <nav className="dir-demo" aria-label="Preview walkthrough">
          <p>Preview walkthrough. Nothing is saved.</p>
          <ol>
            {DEMO_LINKS.map((l) => (
              <li key={l.key}>
                {l.key === demoKey ? <span aria-current="page">{l.label}</span> : <Link href={`/claim?demo=${l.key}`}>{l.label}</Link>}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <ClaimProfile initialName={name} demoKey={demoKey} />
    </section>
  );
}
