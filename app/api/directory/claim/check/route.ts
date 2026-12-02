// Look for the claim's verification token on the person's own site or GitHub.
import { rpc } from "@/lib/dir/db";
import { claimView, getClaim } from "@/lib/dir/claims";
import { checkClaimLinks } from "@/lib/dir/verify";
import { authorizedClaim } from "@/lib/dir/claim-auth";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const lastCheck = new Map<string, number>();

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const c = await authorizedClaim(String(b?.c || ""), String(b?.k || "")).catch(() => null);
  if (!c) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
  const last = lastCheck.get(c.id) ?? 0;
  if (Date.now() - last < 5000) return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
  lastCheck.set(c.id, Date.now());
  const result = await checkClaimLinks(c.links, c.verify_token);
  if (result.ok) {
    await rpc("ella_claim_mark", {
      p_id: c.id,
      p_method: result.method,
      p_value: result.method === "github" ? result.login : result.url,
    });
  }
  console.log(JSON.stringify({ evt: "claim_check", ok: result.ok, method: result.ok ? result.method : null, tried: result.ok ? 0 : result.tried.length }));
  const fresh = await getClaim(c.id);
  return Response.json({ ok: true, found: result.ok, claim: fresh ? claimView(fresh) : null });
}
