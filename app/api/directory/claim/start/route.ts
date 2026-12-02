// Start a claim sign-in: /api/directory/claim/start?provider=github|linkedin_oidc
import { authorizeUrl, enabledProviders, pkcePair, PROVIDERS, publicOrigin, VERIFIER_COOKIE, type Provider } from "@/lib/dir/oauth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const origin = publicOrigin(req);
  const provider = u.searchParams.get("provider") as Provider;
  if (!PROVIDERS.includes(provider)) return Response.redirect(new URL("/claim?error=provider", origin), 303);
  if (!(await enabledProviders()).includes(provider)) return Response.redirect(new URL("/claim?error=unavailable", origin), 303);
  const { verifier, challenge } = pkcePair();
  const redirectTo = `${origin}/api/directory/claim/callback?provider=${provider}`;
  const res = new Response(null, { status: 303, headers: { location: authorizeUrl(provider, redirectTo, challenge) } });
  res.headers.append("set-cookie", `${VERIFIER_COOKIE}=${verifier}; Path=/api/directory/claim; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
  return res;
}
