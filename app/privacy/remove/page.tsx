import type { Metadata } from "next";
import { abs } from "@/lib/data";
import { ROOT_OG_IMAGE } from "@/lib/seo";
import { profilePaths } from "@/lib/privacy";
import RemovalForm from "@/components/RemovalForm";

const title = "Request removal – Ella";
const description = "Ask Ella to remove a featured profile or a Directory listing from the site.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  robots: { index: false },
  openGraph: { type: "website", url: abs("/privacy/remove"), title, description, images: [ROOT_OG_IMAGE] },
  twitter: { card: "summary_large_image", title, description },
  alternates: { canonical: "/privacy/remove" },
};

export default function Page() {
  return (
    <section className="hero wrap compact about privacy">
      <p className="eyebrow">Privacy</p>
      <h1>Request removal</h1>
      <p className="lede">If you would like a profile or a Directory listing taken off the site, fill this in. You can also email <a href="mailto:ella@ellafive.com">ella@ellafive.com</a>.</p>
      <RemovalForm profiles={profilePaths()} />
    </section>
  );
}
