// Self-claimed profiles: create, verify, read. Emails stay in the database
// and in this server module; nothing here returns an email to a browser.
import { createHash, randomBytes } from "node:crypto";
import { rpc } from "./db";

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const randomToken = (bytes = 18) => randomBytes(bytes).toString("base64url");

export function ipHash(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "";
  const ip = fwd.split(",")[0]?.trim() || "unknown";
  // Salted with the server-only write token so the stored hash cannot be reversed by lookup tables.
  return sha256(`${process.env.DIRECTORY_WRITE_TOKEN || "ella"}:${ip}`).slice(0, 32);
}

export type ClaimRow = {
  id: string;
  key_hash: string;
  verify_token: string;
  full_name: string;
  role: string | null;
  org: string | null;
  bio: string | null;
  links: string[];
  email: string | null;
  email_domain: string | null;
  email_code_hash: string | null;
  email_code_expires: string | null;
  email_sends: number;
  email_verified_at: string | null;
  site_verified_at: string | null;
  site_verified_url: string | null;
  github_verified_at: string | null;
  github_verified_login: string | null;
  status: "unverified" | "verified" | "approved" | "rejected";
  auth_provider: "github" | "linkedin_oidc" | null;
  auth_login: string | null;
  auth_name: string | null;
  created_at: string;
};

export async function getClaim(id: string): Promise<ClaimRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return (await rpc<ClaimRow | null>("ella_get_claim", { p_id: id })) ?? null;
}

/** The claimer's own view of their listing. No email is ever stored. */
export function claimView(c: ClaimRow) {
  return {
    id: c.id,
    name: c.full_name,
    role: c.role,
    org: c.org,
    bio: c.bio,
    links: c.links,
    token: c.verify_token,
    signedInWith: c.auth_provider === "github" ? "GitHub" : c.auth_provider === "linkedin_oidc" ? "LinkedIn" : null,
    login: c.auth_login,
    siteVerified: c.site_verified_url,
    status: c.status,
  };
}

export type ApprovedClaim = {
  id: string;
  full_name: string;
  role: string | null;
  org: string | null;
  bio: string | null;
  links: string[];
  auth_provider: "github" | "linkedin_oidc";
  auth_login: string | null;
  site_verified_url: string | null;
  reviewed_at: string | null;
};

export async function approvedClaimsFor(name: string): Promise<ApprovedClaim[]> {
  try {
    return await rpc<ApprovedClaim[]>("ella_approved_claims", { p_name: name }, false);
  } catch {
    return [];
  }
}

export type ClaimRemovalMatch = {
  id: string;
  full_name: string;
  status: string;
  auth_provider: "github" | "linkedin_oidc" | null;
  auth_login: string | null;
  links: string[];
  site_verified_url: string | null;
  removal_requested_at?: string | null;
};

export async function listClaimsByName(name: string): Promise<ClaimRemovalMatch[]> {
  const rows = await rpc<ClaimRemovalMatch[] | null>("ella_list_claims_by_name", { p_name: name });
  return Array.isArray(rows) ? rows : [];
}

export async function flagClaimRemoval(id: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return false;
  const r = await rpc<{ ok?: boolean }>("ella_flag_claim_removal", { p_id: id });
  return r?.ok === true;
}
