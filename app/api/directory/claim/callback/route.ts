// OAuth return: exchange the code, keep only the provider identity in a signed cookie.
import { exchangeCode, PROVIDERS, publicOrigin, readCookie, SESSION_COOKIE, signIdentity, VERIFIER_COOKIE, type Provider } from "@/lib/dir/oauth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const origin = publicOrigin(req);
  const provider = u.searchParams.get("provider") as Provider;
  const code = u.searchParams.get("code");
  const verifier = readCookie(req.headers.get("cookie"), VERIFIER_COOKIE);
  const fail = (e: string) => Response.redirect(new URL(`/claim?error=${e}`, origin), 303);
  if (!PROVIDERS.includes(provider) || !code || !verifier) return fail("signin");
  const id = await exchangeCode(code, verifier, provider).catch(() => null);
  if (!id) return fail("signin");
  console.log(JSON.stringify({ evt: "claim_signin", provider }));
  const res = new Response(null, { status: 303, headers: { location: new URL("/claim", origin).toString() } });
  res.headers.append("set-cookie", `${SESSION_COOKIE}=${encodeURIComponent(signIdentity(id))}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600`);
  res.headers.append("set-cookie", `${VERIFIER_COOKIE}=; Path=/api/directory/claim; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
  return res;
}
