// Claim sign-in through Supabase Auth (GitHub, or LinkedIn via OpenID Connect).
// PKCE against the GoTrue REST API; no client SDK. After the code exchange we
// keep only the provider, its stable user id, the login and display name in a
// short-lived signed cookie, and revoke the Supabase session. Emails are dropped.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type Provider = "github" | "linkedin_oidc";
export const PROVIDERS: Provider[] = ["github", "linkedin_oidc"];
export const PROVIDER_LABEL: Record<Provider, string> = { github: "GitHub", linkedin_oidc: "LinkedIn" };
export const VERIFIER_COOKIE = "ella_claim_pkce";
export const SESSION_COOKIE = "ella_claim_id";

export type ClaimIdentity = { provider: Provider; subject: string; login: string | null; name: string | null; exp: number };

const sb = () => (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const anon = () => process.env.SUPABASE_ANON_KEY || "";
const secret = () => process.env.SUBSCRIBE_SECRET || process.env.DIRECTORY_WRITE_TOKEN || "";

let cache: { at: number; enabled: Provider[] } | null = null;
/** Providers switched on in Supabase Auth. An empty list is cached briefly so a just-enabled provider shows up quickly. */
export async function enabledProviders(): Promise<Provider[]> {
  const ttl = cache && cache.enabled.length ? 300_000 : 10_000;
  if (cache && Date.now() - cache.at < ttl) return cache.enabled;
  if (!sb() || !anon()) return [];
  try {
    const r = await fetch(`${sb()}/auth/v1/settings`, { headers: { apikey: anon() }, cache: "no-store" });
    const j = (await r.json()) as { external?: Record<string, boolean> };
    const enabled = PROVIDERS.filter((p) => j.external?.[p]);
    cache = { at: Date.now(), enabled };
    return enabled;
  } catch {
    return [];
  }
}

/** Public origin of this deployment. Never uses NEXT_PUBLIC_SITE_URL (that is production). */
export function publicOrigin(req: Request): string {
  const url = new URL(req.url);
  const forwarded = (req.headers.get("x-forwarded-host") || "").split(",")[0]?.trim();
  const host = forwarded || req.headers.get("host") || url.host;
  const protoRaw = (req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "") || "https").split(",")[0]?.trim();
  const proto = protoRaw === "http" ? "http" : "https";
  return `${proto}://${host}`;
}

export function pkcePair() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function authorizeUrl(provider: Provider, redirectTo: string, challenge: string): string {
  const p = new URLSearchParams({ provider, redirect_to: redirectTo, code_challenge: challenge, code_challenge_method: "s256" });
  if (provider === "linkedin_oidc") p.set("scopes", "openid profile");
  // Signing out of Ella does not end the visitor's GitHub session, and GitHub would otherwise
  // approve this app silently and sign them straight back in. Supabase forwards prompt to GitHub.
  if (provider === "github") p.set("prompt", "select_account");
  return `${sb()}/auth/v1/authorize?${p}`;
}

type GoTrueUser = {
  identities?: { provider: string; id?: string; identity_data?: Record<string, unknown> }[];
};

export async function exchangeCode(code: string, verifier: string, provider: Provider): Promise<Omit<ClaimIdentity, "exp"> | null> {
  const r = await fetch(`${sb()}/auth/v1/token?grant_type=pkce`, {
    method: "POST",
    headers: { apikey: anon(), "content-type": "application/json" },
    body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
    cache: "no-store",
  });
  if (!r.ok) return null;
  const j = (await r.json()) as { access_token?: string; user?: GoTrueUser };
  const ident = j.user?.identities?.find((i) => i.provider === provider);
  const d = (ident?.identity_data ?? {}) as Record<string, unknown>;
  const s = (k: string) => (typeof d[k] === "string" && (d[k] as string).trim() ? (d[k] as string).trim() : null);
  const subject = s("provider_id") || s("sub") || ident?.id || null;
  // Revoke the Supabase session; the site never uses it again.
  if (j.access_token) {
    fetch(`${sb()}/auth/v1/logout`, { method: "POST", headers: { apikey: anon(), authorization: `Bearer ${j.access_token}` } }).catch(() => {});
  }
  if (!subject) return null;
  return {
    provider,
    subject,
    login: provider === "github" ? s("user_name") || s("preferred_username") : null,
    name: s("full_name") || s("name"),
  };
}

export function signIdentity(id: Omit<ClaimIdentity, "exp">, ttlMs = 60 * 60 * 1000): string {
  const body = Buffer.from(JSON.stringify({ ...id, exp: Date.now() + ttlMs })).toString("base64url");
  const sig = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function readIdentity(cookieHeader: string | null): ClaimIdentity | null {
  const raw = (cookieHeader || "").split(/;\s*/).find((c) => c.startsWith(`${SESSION_COOKIE}=`))?.slice(SESSION_COOKIE.length + 1);
  if (!raw || !secret()) return null;
  const [body, sig] = decodeURIComponent(raw).split(".");
  if (!body || !sig) return null;
  const want = Buffer.from(createHmac("sha256", secret()).update(body).digest("base64url"));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const id = JSON.parse(Buffer.from(body, "base64url").toString()) as ClaimIdentity;
    return id.exp > Date.now() && PROVIDERS.includes(id.provider) ? id : null;
  } catch {
    return null;
  }
}

export function readCookie(cookieHeader: string | null, name: string): string | null {
  const v = (cookieHeader || "").split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);
  return v ? decodeURIComponent(v) : null;
}

const PAST = "Thu, 01 Jan 1970 00:00:00 GMT";
/** Session and sign-out responses must never be stored by a shared cache. */
export const CLAIM_NO_STORE = "private, no-store, no-cache, max-age=0, must-revalidate";

function requestHost(req: Request): string {
  return (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(",")[0]?.trim().toLowerCase().replace(/:\d+$/, "") || "";
}

/** Set the short-lived signed identity cookie. Attributes must stay in lockstep with clearClaimSessionCookies. */
export function setClaimSessionCookie(res: Response, token: string) {
  res.headers.append("set-cookie", `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600`);
}

function appendClear(res: Response, name: string, path: string, domain?: string) {
  const domainPart = domain ? `; Domain=${domain}` : "";
  res.headers.append("set-cookie", `${name}=; Path=${path}${domainPart}; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Expires=${PAST}`);
}

/**
 * Expire every claim-auth cookie variant the browser may still hold: the session
 * cookie and the PKCE verifier, host-only and Domain-scoped, at the paths we set
 * them on. Also set no-store so a CDN cannot reuse this response.
 */
export function clearClaimSessionCookies(res: Response, req?: Request) {
  const paths = ["/", "/api/directory/claim"];
  const domains: (string | undefined)[] = [undefined];
  const host = req ? requestHost(req) : "";
  if (host && host !== "localhost" && !/^\d/.test(host)) {
    domains.push(host, `.${host}`);
    const labels = host.split(".");
    if (labels.length > 2) {
      const parent = labels.slice(1).join(".");
      if (parent.includes(".")) domains.push(parent, `.${parent}`);
    }
  }
  const unique = [...new Set(domains)];
  for (const name of [SESSION_COOKIE, VERIFIER_COOKIE]) {
    for (const path of paths) {
      for (const domain of unique) appendClear(res, name, path, domain);
    }
  }
  res.headers.set("Cache-Control", CLAIM_NO_STORE);
  res.headers.set("Pragma", "no-cache");
  res.headers.set("Expires", "0");
}

/** Top-level POST sign-out: clear cookies, then 303 to /claim?signedout=1 so the next render cannot reuse in-memory auth state. */
export function signOutResponse(req: Request): Response {
  const res = new Response(null, { status: 303, headers: { Location: new URL("/claim?signedout=1", publicOrigin(req)).toString() } });
  clearClaimSessionCookies(res, req);
  return res;
}
