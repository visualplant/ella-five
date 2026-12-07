import { ogSize } from "@/lib/og";
import { publishedDirectoryPerson } from "@/lib/dir/people-db";
import { directoryShareCard } from "@/lib/dir/share-card";

export const size = ogSize;
export const contentType = "image/png";
export const dynamic = "force-dynamic";
// Static fallback; the page's generateMetadata sets the per-person alt on og:image and twitter:image.
export const alt = "Directory record";

export default async function OG({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const person = await publishedDirectoryPerson(slug);
  // Only published directory people get a card; pending, hidden or suppressed rows stay invisible.
  if (!person) return new Response("Not found", { status: 404 });
  return directoryShareCard(person);
}
