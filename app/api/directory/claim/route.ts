// Claim your profile.
// GET  → which sign-ins are on, who is signed in, and (with ?c=&k=) the claim itself.
// POST → save the signed-in person's self-described listing. Requires a GitHub or LinkedIn sign-in.
import { rpc, dbConfigured } from "@/lib/dir/db";
import { claimView, getClaim, ipHash, randomToken, sha256 } from "@/lib/dir/claims";
import { authorizedClaim } from "@/lib/dir/claim-auth";
import { CLAIM_NO_STORE, enabledProviders, PROVIDER_LABEL, readIdentity } from "@/lib/dir/oauth";
import { cleanText, isPlausibleName, normalizeUrl } from "@/lib/dir/text";
import { queueNotice } from "@/lib/dir/notify";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = readIdentity(req.headers.get("cookie"));
  const providers = await enabledProviders();
  let claim = null;
  if (dbConfigured() && u.searchParams.get("c")) {
    const c = await authorizedClaim(u.searchParams.get("c") || "", u.searchParams.get("k") || "").catch(() => null);
    claim = c ? claimView(c) : null;
  }
  return Response.json(
    {
      ok: true,
      providers: providers.map((p) => ({ id: p, label: PROVIDER_LABEL[p] })),
      identity: id ? { provider: PROVIDER_LABEL[id.provider], login: id.login, name: id.name } : null,
      claim,
    },
    { headers: { "Cache-Control": CLAIM_NO_STORE, Pragma: "no-cache", Expires: "0", Vary: "Cookie" } },
  );
}

export async function POST(req: Request) {
  const id = readIdentity(req.headers.get("cookie"));
  if (!id) return Response.json({ ok: false, error: "signin" }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  const name = cleanText(b.name, 80);
  if (!isPlausibleName(name)) return Response.json({ ok: false, error: "name" }, { status: 400 });
  const rawLinks: unknown[] = Array.isArray(b.links) ? b.links.slice(0, 5) : [];
  const links = rawLinks.map(normalizeUrl).filter((x): x is string => Boolean(x));
  // The signed-in GitHub account is always one of the listing's links.
  if (id.provider === "github" && id.login) links.unshift(`https://github.com/${id.login}`);
  const uniq = Array.from(new Set(links)).slice(0, 6);
  if (!dbConfigured()) return Response.json({ ok: false, error: "unavailable" }, { status: 503 });
  const key = randomToken(18);
  try {
    const r = await rpc<{ ok: boolean; id?: string; error?: string; updated?: boolean }>("ella_upsert_auth_claim", {
      p_key_hash: sha256(key),
      p_verify_token: `ella-verify-${randomToken(15)}`,
      p_provider: id.provider,
      p_subject: id.subject,
      p_login: id.login,
      p_auth_name: id.name,
      p_full_name: name,
      p_role: cleanText(b.role, 80) || null,
      p_org: cleanText(b.org, 80) || null,
      p_bio: cleanText(b.bio, 300) || null,
      p_links: uniq,
      p_ip_hash: ipHash(req),
    });
    if (!r.ok || !r.id) return Response.json({ ok: false, error: r.error || "failed" }, { status: r.error === "rate_limited" ? 429 : 400 });
    const c = await getClaim(r.id);
    // A brand-new listing (not an edit of an existing one) gets one notice to ella@.
    if (!r.updated) {
      const role = [cleanText(b.role, 80), cleanText(b.org, 80)].filter(Boolean).join(" · ");
      const via = id.provider === "github" ? `GitHub${id.login ? ` (@${id.login})` : ""}` : "LinkedIn";
      queueNotice({
        kind: "directory-entry",
        subject: `New directory entry: ${name}`,
        lines: [
          ["Name", name],
          ["Link", uniq.join(", ") || "None"],
          ["Role", role || "Not given"],
          ["Source", `Add yourself, signed in with ${via}`],
          ["Status", "Verified sign-in, awaiting your review (not public until approved)"],
        ],
      });
    }
    return Response.json({ ok: true, id: r.id, key, claim: c ? claimView(c) : null });
  } catch (e) {
    console.error("claim save failed", (e as Error).message);
    return Response.json({ ok: false, error: "failed" }, { status: 500 });
  }
}
