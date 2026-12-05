// Confirmed tips from Rising Stars and the People page. Stored in Supabase
// (private.person_tip); a tipped person who is not already known is added to the
// directory as a pending entry (not public until Ella reviews it). Each recorded tip
// sends one combined notice to ella@ellafive.com. Nothing here reaches a public page.
import { SITE, categories } from "@/lib/data";
import { people } from "@/lib/people";
import { loadRising } from "@/lib/rising";
import { pslug } from "@/lib/verticals";
import { rpc, dbConfigured } from "./db";
import { ipHash } from "./claims";
import { queueNotice } from "./notify";
import { cleanText, normalizeUrl } from "./text";

export type TipSource = "rising" | "people";

export type TipInput = {
  source: TipSource;
  name: unknown;
  url?: unknown;
  category?: unknown;
  note?: unknown;
  query?: unknown;
  /** A list member, by public list slug and name. Anyone else is recorded without identity. */
  submittedBy?: { slug: string; name: string } | null;
};

export type TipResult =
  | { ok: true; duplicate?: boolean; suppressed?: boolean; tipId?: string; createdPerson?: boolean; matchedExisting?: boolean }
  | { ok: false; error: "name" | "link" | "rate_limited" | "unavailable" | "failed"; status: number };

type RpcPerson = { id: string; slug: string; full_name: string; tier: string; status: string };
type RpcResult = {
  ok: boolean;
  error?: string;
  duplicate?: boolean;
  suppressed?: boolean;
  tip_id?: string;
  matched_existing?: boolean;
  created_person?: boolean;
  person?: RpcPerson | null;
  list_slug?: string | null;
  claim_id?: string | null;
};

const validCats = new Set(categories.map((c) => c.slug));

/** The person is on Ella's lists or Rising Stars (site files): their profile slug and path. */
function listMatch(name: string): { slug: string; path: string } | null {
  const slug = pslug(name);
  if (!slug) return null;
  const e = people().get(slug);
  if (e) return { slug, path: `/${e.home}/${e.slug}` };
  const r = loadRising().people.find((p) => p.slug === slug);
  return r ? { slug, path: `/rising-stars#${slug}` } : null;
}

export async function recordTip(req: Request, t: TipInput): Promise<TipResult> {
  const name = cleanText(t.name, 120);
  if (name.length < 3) return { ok: false, error: "name", status: 400 };
  const rawUrl = cleanText(t.url, 300);
  const url = rawUrl ? normalizeUrl(rawUrl) : null;
  if (rawUrl && !url) return { ok: false, error: "link", status: 400 };
  const category = typeof t.category === "string" && validCats.has(t.category) ? t.category : null;
  const note = cleanText(t.note, 1000) || null;
  const query = cleanText(t.query, 100) || null;
  if (!dbConfigured()) return { ok: false, error: "unavailable", status: 503 };

  const onList = listMatch(name);
  let r: RpcResult;
  try {
    r = await rpc<RpcResult>("ella_record_tip", {
      p_source: t.source,
      p_name: name,
      p_url: url,
      p_category: category,
      p_note: note,
      p_query: query,
      p_submitted_by_slug: t.submittedBy?.slug ?? null,
      p_submitted_by_name: t.submittedBy?.name ?? null,
      p_ip_hash: ipHash(req),
      p_list_slug: onList?.slug ?? null,
    });
  } catch (e) {
    console.error("tip save failed", (e as Error).message);
    return { ok: false, error: "failed", status: 500 };
  }
  if (!r.ok) {
    const error = r.error === "rate_limited" ? "rate_limited" : r.error === "name" ? "name" : "failed";
    return { ok: false, error, status: error === "rate_limited" ? 429 : 400 };
  }
  if (r.suppressed) {
    console.log("tip dropped: suppressed name");
    return { ok: true, suppressed: true };
  }
  if (r.duplicate) return { ok: true, duplicate: true };

  queueNotice(tipNotice({ name, url, category, note, source: t.source, submittedBy: t.submittedBy ?? null, r, onList }));
  return { ok: true, tipId: r.tip_id, createdPerson: r.created_person, matchedExisting: r.matched_existing };
}

function tipNotice(o: {
  name: string;
  url: string | null;
  category: string | null;
  note: string | null;
  source: TipSource;
  submittedBy: { slug: string; name: string } | null;
  r: RpcResult;
  onList: { slug: string; path: string } | null;
}) {
  const { r } = o;
  const p = r.person;
  const catName = o.category ? categories.find((c) => c.slug === o.category)?.name || o.category : "Not given";
  let directory: string;
  if (r.created_person && p) {
    directory = `No. Added to the directory as a pending entry (slug ${p.slug}). Not public until you review it.`;
  } else if (o.onList) {
    directory = `Yes, on Ella's lists: ${SITE}${o.onList.path}`;
  } else if (p) {
    directory = `Yes (slug ${p.slug}, ${p.tier}, ${p.status})`;
  } else if (r.claim_id) {
    directory = `Yes, an approved self-claimed listing (claim ${r.claim_id})`;
  } else {
    directory = "Yes";
  }
  const submitter = o.submittedBy
    ? `${o.submittedBy.name} (list member, ${o.submittedBy.slug})`
    : "A visitor with a confirmed email (address not kept)";
  const lines: [string, string][] = [
    ["Name", o.name],
    ["Link", o.url || "None"],
    ["Category", catName],
    ["Already in the directory", directory],
    ["Submitted by", submitter],
    ["Form", o.source === "rising" ? "Rising Stars tip" : "People page tip"],
  ];
  if (o.note) lines.push(["Note", o.note]);
  return {
    kind: "tip",
    subject: r.created_person ? `New tip, added to the directory: ${o.name}` : `New tip: ${o.name}`,
    lines,
  };
}
