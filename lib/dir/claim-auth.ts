// Claimer authorization: the claim id plus the private key returned when it was created.
import { timingSafeEqual } from "node:crypto";
import { getClaim, sha256 } from "./claims";

export async function authorizedClaim(id: string, key: string) {
  if (!id || !key) return null;
  const c = await getClaim(id);
  if (!c) return null;
  const a = Buffer.from(c.key_hash), b = Buffer.from(sha256(key));
  return a.length === b.length && timingSafeEqual(a, b) ? c : null;
}
