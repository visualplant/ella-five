// One lookup for the directory page: Ella's own lists first, then approved
// self-claimed profiles, then the structured-sources card. Nothing else.
import { listLookup } from "@/lib/public";
import { approvedClaimsFor, type ApprovedClaim } from "./claims";
import { structuredLookup, type StructuredCard } from "./structured";
import { foldName } from "./text";

export type VettedHit = { id: string; name: string; href: string; secondary: string };

export type DirectoryLookup = {
  query: string;
  /** Ella's own people who match the query exactly by name. When set, nothing else is looked up. */
  exact: VettedHit[];
  /** Ella's people whose profiles mention the query (shown below the main result). */
  related: VettedHit[];
  main:
    | { kind: "vetted" }
    | { kind: "claim"; claim: ApprovedClaim }
    | { kind: "structured"; card: StructuredCard }
    | { kind: "none"; reason: string; detail?: string };
};

export function vettedHits(q: string): VettedHit[] {
  // Name, role or org only: profile prose never finds a person here.
  return listLookup(q);
}

/**
 * `suggest` forces the not-found view (tip and add-yourself) for a name, skipping the approved-claim
 * and Wikipedia/Wikidata lookups. List matches are still found first, so they are never hidden.
 */
export async function directoryLookup(q: string, opts: { suggest?: boolean } = {}): Promise<DirectoryLookup> {
  const query = q.trim().slice(0, 100);
  const hits = vettedHits(query);
  const folded = foldName(query);
  const exact = hits.filter((h) => foldName(h.name) === folded);
  if (exact.length) return { query, exact, related: [], main: { kind: "vetted" } };
  const related = hits.slice(0, 6);
  if (opts.suggest) return { query, exact, related, main: { kind: "none", reason: "suggest" } };

  const claims = await approvedClaimsFor(query);
  if (claims.length === 1) return { query, exact, related, main: { kind: "claim", claim: claims[0] } };

  const s = await structuredLookup(query);
  if (s.kind === "card") return { query, exact, related, main: { kind: "structured", card: s.card } };
  return { query, exact, related, main: { kind: "none", reason: claims.length > 1 ? "ambiguous_claims" : s.reason, ...(s.detail ? { detail: s.detail } : {}) } };
}
