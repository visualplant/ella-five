// Admin-only, read-only view of the badge load log (middleware.ts writes it).
// Authorization: Bearer <LIST_UPDATE_ADMIN_TOKEN or DIRECTORY_WRITE_TOKEN>, same as /api/admin/directory-queue.
// GET /api/admin/badge-loads                 → { total, by_host, by_host_and_badge, by_ua_class } with counts, first_seen, last_seen
// GET /api/admin/badge-loads?since=ISO_DATE  → only loads at or after that time
// GET /api/admin/badge-loads?raw=1[&limit=N] → also the newest raw rows (default 200, max 1000)
import { createHash, timingSafeEqual } from "node:crypto";
import { rpc, dbConfigured } from "@/lib/dir/db";

export const dynamic = "force-dynamic";

const h = (s: string) => createHash("sha256").update(s).digest();
function authorized(req: Request): boolean {
  const given = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!given) return false;
  return [process.env.LIST_UPDATE_ADMIN_TOKEN, process.env.DIRECTORY_WRITE_TOKEN]
    .filter((t): t is string => Boolean(t))
    .some((t) => timingSafeEqual(h(t), h(given)));
}

export async function GET(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!dbConfigured()) return Response.json({ error: "unavailable" }, { status: 503 });
  const q = new URL(req.url).searchParams;
  const sinceRaw = q.get("since");
  let since: string | null = null;
  if (sinceRaw) {
    const t = new Date(sinceRaw);
    if (Number.isNaN(t.getTime())) return Response.json({ error: "bad_since" }, { status: 400 });
    since = t.toISOString();
  }
  const raw = q.get("raw") === "1" || q.get("raw") === "true";
  const limit = Math.min(1000, Math.max(1, Number(q.get("limit")) || 200));
  const data = await rpc("ella_badge_loads", { p_since: since, p_raw: raw, p_limit: limit });
  return Response.json(data, { headers: { "Cache-Control": "no-store" } });
}
