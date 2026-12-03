// Badge click path: /b/{YYYY-MM-DD}/{category}/{rank:02} -> 302 to the tagged archive cell.
// Embeds link here (lib/badge.ts badgeClickPath) so every click is its own request path in Web Analytics
// and Observability, without needing UTM breakdowns. The redirect is never cached, so every click reaches
// this function. The destination is built only from validated data (a real week, category and rank),
// never from the request, so it cannot be used as an open redirect.
import { allAppearances } from "@/lib/badge-data";
import { badgeTarget } from "@/lib/badge";

export const dynamic = "force-dynamic";

const NO_STORE = "no-store, no-cache, must-revalidate, private";

export async function GET(_req: Request, { params }: { params: Promise<{ week: string; category: string; rank: string }> }) {
  const { week, category, rank } = await params;
  const m = /^0([1-5])$/.exec(rank);
  const a = m && allAppearances().find((x) => x.week === week && x.category === category && x.rank === Number(m[1]));
  if (!a) return new Response("Not found", { status: 404, headers: { "Cache-Control": NO_STORE, "X-Robots-Tag": "noindex" } });
  // badgeTarget gives /archive/{week}?utm_...#col-{category}-{rank} with an unpadded rank, the id the archive board renders.
  return new Response(null, { status: 302, headers: { Location: badgeTarget(a), "Cache-Control": NO_STORE, "X-Robots-Tag": "noindex" } });
}

export const HEAD = GET;
