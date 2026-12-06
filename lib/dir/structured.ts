// Structured-sources lookup for people who are not on Ella's lists.
// Sources: Wikidata (identity, occupation, employers with dates), the English
// Wikipedia summary (quoted verbatim, or a section when the sitelink redirects), the GitHub account Wikidata links to,
// and the official website Wikidata lists. No search engines, no LLM text.
// A card is returned only when one Wikidata person matches the full name and
// that person is clearly in AI or tech; otherwise the caller shows no card.
import { personHeadline } from "./headline";
import { firstSentences, htmlToPlain, mentionsName } from "./wiki-text";
import { foldName } from "./text";

const UA = "EllaFive/1.0 (https://ellafive.com; directory lookup)";
const DAY = 60 * 60 * 24;

type Snak = { datavalue?: { value?: unknown } };
type Statement = { mainsnak: Snak; rank: "preferred" | "normal" | "deprecated"; qualifiers?: Record<string, Snak[]> };
type Entity = {
  id: string;
  labels?: Record<string, { value: string }>;
  descriptions?: Record<string, { value: string }>;
  aliases?: Record<string, { value: string }[]>;
  claims?: Record<string, Statement[]>;
  sitelinks?: Record<string, { title: string }>;
};

export type StructuredCard = {
  name: string;
  description: string | null;
  /** Current role from the summary ("CEO of Tesla and SpaceX"), else the description without "(born …)". */
  headline: string | null;
  roles: { org: string; title: string | null; since: string | null; dated: boolean }[];
  lastRole: { org: string; title: string | null; from: string | null; to: string | null } | null;
  summary: string | null;
  links: { label: string; url: string }[];
  sources: { label: string; url: string }[];
  wikidataId: string;
  checked: string;
};

export type LookupOutcome =
  | { kind: "card"; card: StructuredCard }
  | { kind: "none"; reason: "no_match" | "not_tech" | "ambiguous" | "unavailable"; detail?: string };

async function getJson<T>(url: string, cacheFor: number | 0 = DAY): Promise<T | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" }, signal: ctrl.signal, ...(cacheFor ? { next: { revalidate: cacheFor } } : { cache: "no-store" as const }) });
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

const wd = (params: Record<string, string>) =>
  `https://www.wikidata.org/w/api.php?${new URLSearchParams({ format: "json", origin: "*", ...params })}`;

const ids = (e: Entity, p: string) =>
  (e.claims?.[p] ?? [])
    .filter((s) => s.rank !== "deprecated")
    .map((s) => (s.mainsnak.datavalue?.value as { id?: string } | undefined)?.id)
    .filter((x): x is string => Boolean(x));
const strings = (e: Entity, p: string) =>
  (e.claims?.[p] ?? [])
    .filter((s) => s.rank !== "deprecated")
    .map((s) => s.mainsnak.datavalue?.value)
    .filter((x): x is string => typeof x === "string");
const qTime = (s: Statement, p: string): string | null => {
  const v = s.qualifiers?.[p]?.[0]?.datavalue?.value as { time?: string; precision?: number } | undefined;
  return v?.time ?? null;
};
const qIds = (s: Statement, ps: string[]) =>
  ps.flatMap((p) => (s.qualifiers?.[p] ?? []).map((q) => (q.datavalue?.value as { id?: string } | undefined)?.id)).filter((x): x is string => Boolean(x));

// Wikidata time "+2023-02-00T00:00:00Z" → sortable key and a readable year or "Mon YYYY".
function timeKey(t: string | null): string {
  return t ? t.replace(/^\+/, "").slice(0, 10).replace(/-00/g, "-01") : "";
}
function timeLabel(t: string | null): string | null {
  if (!t) return null;
  const m = /^\+?(\d{4})-(\d{2})/.exec(t);
  if (!m) return null;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const mo = Number(m[2]);
  return mo >= 1 && mo <= 12 ? `${months[mo - 1]} ${m[1]}` : m[1];
}

const TECH = /\b(artificial intelligence|AI|machine learning|deep learning|neural|computer scien\w*|computer vision|natural language processing|software|programmer|computer programmer|roboticist|robotics|data scien\w*|technology (company|corporation|conglomerate)|tech company|internet company|semiconductor|computing|chatbot|language model)\b/i;

const label = (e: Entity | undefined) => e?.labels?.en?.value ?? null;
const desc = (e: Entity | undefined) => e?.descriptions?.en?.value ?? null;

function nameMatches(e: Entity, q: string): boolean {
  const names = [label(e), ...(e.aliases?.en ?? []).map((a) => a.value)].filter(Boolean) as string[];
  return names.some((n) => foldName(n) === q);
}

export async function structuredLookup(rawName: string): Promise<LookupOutcome> {
  const q = foldName(rawName);
  if (q.split(" ").length < 2) return { kind: "none", reason: "no_match" };
  // Wikidata's search sometimes answers empty; retry once, then try the English Wikipedia title.
  const searchOnce = (retry = false) =>
    getJson<{ search?: { id: string }[] }>(
      wd({ action: "wbsearchentities", search: rawName.trim(), language: "en", uselang: "en", type: "item", limit: "10", ...(retry ? { continue: "0" } : {}) }),
      0, // never cache search answers, so an empty or failed answer is not kept
    );
  let search = await searchOnce();
  if (!search?.search?.length) {
    await new Promise((r) => setTimeout(r, 250));
    search = (await searchOnce(true)) ?? search;
  }
  let candIds = (search?.search ?? []).map((s) => s.id).slice(0, 10);
  if (!candIds.length) {
    const byTitle = await getJson<{ entities?: Record<string, { id?: string; missing?: string }> }>(
      wd({ action: "wbgetentities", sites: "enwiki", titles: rawName.trim(), normalize: "1", redirects: "yes", props: "info" }),
      0,
    );
    candIds = Object.values(byTitle?.entities ?? {}).map((e) => e.id).filter((x): x is string => Boolean(x) && /^Q\d+$/.test(x!));
    if (!candIds.length && !search && !byTitle) return { kind: "none", reason: "unavailable" };
  }
  if (!candIds.length) return { kind: "none", reason: "no_match", detail: "no_candidates" };

  const got = await getJson<{ entities?: Record<string, Entity> }>(
    wd({ action: "wbgetentities", ids: candIds.join("|"), props: "labels|descriptions|aliases|claims|sitelinks", languages: "en" }),
  );
  if (!got?.entities) return { kind: "none", reason: "unavailable" };
  const people = candIds
    .map((id) => got.entities![id])
    .filter((e): e is Entity => Boolean(e) && ids(e, "P31").includes("Q5") && nameMatches(e, q));
  if (!people.length) {
    const humans = candIds.filter((id) => got.entities![id] && ids(got.entities![id], "P31").includes("Q5")).length;
    return { kind: "none", reason: "no_match", detail: `candidates=${candIds.length} entities=${Object.keys(got.entities).length} humans=${humans}` };
  }

  // Labels and descriptions for occupations, fields, employers and role qualifiers.
  const refIds = new Set<string>();
  for (const p of people) {
    for (const prop of ["P106", "P101", "P108"]) ids(p, prop).forEach((x) => refIds.add(x));
    for (const s of p.claims?.P108 ?? []) qIds(s, ["P39", "P2868", "P794"]).forEach((x) => refIds.add(x));
  }
  const refs: Record<string, Entity> = {};
  const refList = Array.from(refIds);
  for (let i = 0; i < refList.length; i += 50) {
    const r = await getJson<{ entities?: Record<string, Entity> }>(
      wd({ action: "wbgetentities", ids: refList.slice(i, i + 50).join("|"), props: "labels|descriptions", languages: "en" }),
    );
    Object.assign(refs, r?.entities ?? {});
  }

  const isTech = (p: Entity) => {
    const texts = [
      desc(p),
      ...ids(p, "P106").map((x) => label(refs[x])),
      ...ids(p, "P101").map((x) => label(refs[x])),
      ...ids(p, "P108").flatMap((x) => [label(refs[x]), desc(refs[x])]),
    ].filter(Boolean) as string[];
    return texts.some((t) => TECH.test(t));
  };
  const tech = people.filter(isTech);
  if (!tech.length) return { kind: "none", reason: "not_tech" };
  const weight = (e: Entity) => Object.keys(e.sitelinks ?? {}).length;
  tech.sort((a, b) => weight(b) - weight(a));
  // Two plausible namesakes and no clear leader: show nothing rather than guess.
  if (tech.length > 1 && weight(tech[0]) < Math.max(3, weight(tech[1]) * 3)) return { kind: "none", reason: "ambiguous" };
  const person = tech[0];

  const wdUrl = `https://www.wikidata.org/wiki/${person.id}`;
  const sources: StructuredCard["sources"] = [{ label: "Wikidata", url: wdUrl }];
  const links: StructuredCard["links"] = [];

  let summary: string | null = null;
  let extract = "";
  const enTitle = person.sitelinks?.enwiki?.title;
  if (enTitle) {
    const wpUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(enTitle.replace(/ /g, "_"))}`;
    const wiki = await wikipediaPersonText(enTitle, person);
    if (wiki) {
      extract = wiki.text;
      const quoted = firstSentences(wiki.text, 320);
      // Own-article extracts may use a nickname ("Andy" vs "Andrew"); section
      // fallbacks must name the person so a company or list section is not quoted.
      if (quoted && (wiki.from === "article" || mentionsPerson(quoted, person))) summary = quoted;
    }
    links.push({ label: "Wikipedia", url: wpUrl });
    sources.push({ label: "Wikipedia", url: wpUrl });
  }

  // Employers. Current = no end date; dated claims first, newest start first; preferred rank breaks ties.
  const emp = (person.claims?.P108 ?? []).filter((s) => s.rank !== "deprecated" && (s.mainsnak.datavalue?.value as { id?: string })?.id);
  const roleOf = (s: Statement) => {
    const orgId = (s.mainsnak.datavalue!.value as { id: string }).id;
    const org = label(refs[orgId]);
    const titleIds = qIds(s, ["P39", "P2868", "P794"]);
    const title = titleIds.map((x) => label(refs[x])).filter(Boolean).join(", ") || null;
    return { org, title, start: qTime(s, "P580"), end: qTime(s, "P582") || qTime(s, "P1326"), rank: s.rank };
  };
  const all = emp.map(roleOf).filter((r) => r.org);
  // Wikidata keeps old jobs with no end date, so a current role must be corroborated:
  // preferred rank, or a start date in the last six years, or (undated only) the org
  // named in the Wikipedia summary. Older dated claims are not shown as current. If any current claim is preferred, only preferred claims count.
  // A title is shown only when the claim is preferred or dated.
  const year = new Date().getUTCFullYear();
  const startYear = (t: string | null) => (t ? Number(/^\+?(\d{4})/.exec(t)?.[1] || 0) : 0);
  const inSummary = (org: string) => Boolean(extract && ` ${foldName(extract)} `.includes(` ${foldName(org)} `));
  const open = all.filter((r) => !r.end);
  const preferred = open.filter((r) => r.rank === "preferred");
  const eligible = (preferred.length ? preferred : open).filter(
    (r) => r.rank === "preferred" || startYear(r.start) >= year - 6 || (!r.start && inSummary(r.org!)),
  );
  const current = eligible.sort(
    (a, b) => (b.rank === "preferred" ? 1 : 0) - (a.rank === "preferred" ? 1 : 0) || timeKey(b.start).localeCompare(timeKey(a.start)),
  );
  const roles = current.slice(0, 2).map((r) => ({
    org: r.org!,
    title: r.rank === "preferred" || r.start ? r.title : null,
    since: timeLabel(r.start),
    dated: Boolean(r.start),
  }));
  let lastRole: StructuredCard["lastRole"] = null;
  if (!roles.length && !open.length) {
    const past = all.filter((r) => r.end).sort((a, b) => timeKey(b.end).localeCompare(timeKey(a.end)))[0];
    if (past) lastRole = { org: past.org!, title: past.title, from: timeLabel(past.start), to: timeLabel(past.end) };
  }

  const site = strings(person, "P856")[0];
  if (site && /^https?:\/\//.test(site)) links.push({ label: "Website", url: site });
  const gh = strings(person, "P2037")[0];
  if (gh && /^[a-z0-9-]{1,39}$/i.test(gh)) {
    links.push({ label: "GitHub", url: `https://github.com/${gh}` });
    sources.push({ label: "GitHub", url: `https://github.com/${gh}` });
  }
  const x = strings(person, "P2002")[0];
  if (x && /^\w{1,15}$/.test(x)) links.push({ label: "X", url: `https://x.com/${x}` });
  const li = strings(person, "P6634")[0];
  if (li && /^[\w-]{2,100}$/.test(li)) links.push({ label: "LinkedIn", url: `https://www.linkedin.com/in/${li}` });
  const scholar = strings(person, "P1960")[0];
  if (scholar && /^[\w-]{6,20}$/.test(scholar)) links.push({ label: "Google Scholar", url: `https://scholar.google.com/citations?user=${scholar}` });

  return {
    kind: "card",
    card: {
      name: label(person) ?? rawName.trim(),
      description: desc(person),
      headline: personHeadline(extract, desc(person)),
      roles,
      lastRole,
      summary,
      links,
      sources,
      wikidataId: person.id,
      checked: new Date().toISOString(),
    },
  };
}

const wikiApi = (params: Record<string, string>) =>
  `https://en.wikipedia.org/w/api.php?${new URLSearchParams({ format: "json", formatversion: "2", origin: "*", ...params })}`;

function personNames(person: Entity): string[] {
  return [label(person), ...(person.aliases?.en ?? []).map((a) => a.value)].filter((n): n is string => Boolean(n));
}

function mentionsPerson(text: string, person: Entity): boolean {
  return mentionsName(text, personNames(person), foldName);
}

type WikiSummary = {
  extract?: string;
  type?: string;
  title?: string;
  wikibase_item?: string;
  titles?: { normalized?: string; canonical?: string };
};

/**
 * Plain text about this person from English Wikipedia.
 * The REST summary follows sitelink redirects, so a person whose page
 * redirects to a company article would otherwise be quoted as that company.
 * When the summary is a different Wikidata item, use a section only if the
 * redirect points at one and that text names the person; otherwise quote nothing.
 */
async function wikipediaPersonText(
  enTitle: string,
  person: Entity,
): Promise<{ text: string; from: "article" | "section" } | null> {
  const titleKey = enTitle.replace(/ /g, "_");
  const s = await getJson<WikiSummary>(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titleKey)}`,
  );
  if (s?.extract && s.type !== "disambiguation") {
    // The REST summary follows redirects, so compare the item (and title if the
    // item is missing) before treating the lead as this person's article.
    if (s.wikibase_item === person.id) return { text: s.extract, from: "article" };
    const sameTitle = foldName(s.titles?.normalized || s.title || "") === foldName(enTitle);
    if (!s.wikibase_item && sameTitle) return { text: s.extract, from: "article" };
  }

  const q = await getJson<{ query?: { redirects?: { from: string; to: string; tofragment?: string }[] } }>(
    wikiApi({ action: "query", titles: enTitle, redirects: "1" }),
  );
  const redir = q?.query?.redirects?.[0];
  if (!redir?.to || !redir.tofragment) return null;
  const section = await wikipediaSectionPlain(redir.to, redir.tofragment);
  if (!section || !mentionsPerson(section, person)) return null;
  return { text: section, from: "section" };
}

async function wikipediaSectionPlain(pageTitle: string, fragment: string): Promise<string | null> {
  const sections = await getJson<{ parse?: { sections?: { index: number | string; line: string; anchor: string }[] } }>(
    wikiApi({ action: "parse", page: pageTitle, prop: "sections" }),
  );
  const frag = fragment.replace(/ /g, "_");
  const sec = (sections?.parse?.sections ?? []).find(
    (x) => x.anchor === fragment || x.anchor === frag || x.line === fragment || x.line.replace(/ /g, "_") === frag,
  );
  if (!sec) return null;
  const parsed = await getJson<{ parse?: { text?: string | { ["*"]?: string } } }>(
    wikiApi({
      action: "parse",
      page: pageTitle,
      section: String(sec.index),
      prop: "text",
      disableeditsection: "1",
      disablelimitreport: "1",
    }),
  );
  const html = typeof parsed?.parse?.text === "string" ? parsed.parse.text : parsed?.parse?.text?.["*"] ?? "";
  if (!html) return null;
  const plain = htmlToPlain(html, fragment.replace(/_/g, " "));
  return plain || null;
}
