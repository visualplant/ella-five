import { ogSize } from "@/lib/og";
import { publishedDirectoryPerson } from "@/lib/dir/people-db";
import { directoryShareCard } from "@/lib/dir/share-card";
import { card } from "@/lib/og";
import { risingOnlyPerson } from "@/lib/rising-profile";
import { categoryName } from "@/lib/rising";

export const size = ogSize;
export const contentType = "image/png";
export const dynamic = "force-dynamic";
// Static fallback; the page's generateMetadata sets the per-person alt on og:image and twitter:image.
export const alt = "Directory record";

export default async function OG({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const rising = risingOnlyPerson(slug);
  if (rising) {
    const ro = [rising.role, rising.org].filter(Boolean).join(", ");
    return card({ eyebrow: `Rising Stars · ${categoryName(rising.category)}`, title: rising.name, lines: [ro.length > 90 ? ro.slice(0, 88).trimEnd() + "…" : ro] });
  }
  const person = await publishedDirectoryPerson(slug);
  // Only published directory people get a card; pending, hidden or suppressed rows stay invisible.
  if (!person) return new Response("Not found", { status: 404 });
  return directoryShareCard(person);
}
