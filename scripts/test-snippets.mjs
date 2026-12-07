// Search snippets: length limits, unique titles, honest wording, no availability or rank language, no personal names.
import fs from "fs";
import path from "path";
import { personSnippet, directorySnippet, categoryDescription, postSnippet, walkThrough, trimTo, sentences, TITLE_MAX, DESC_MAX } from "../lib/snippets.ts";

let failed = 0;
const assert = (name, cond) => { if (!cond) { failed++; console.error("FAIL", name); } else console.log("ok  ", name); };
const NOUN = { technical: "engineers", design: "designers", research: "researchers", product: "product leaders", growth: "growth marketers" };
const BAD = /open to work|available for|looking for (a )?(role|job|work)|for hire|hiring|seeking|rank\b|#\d|\bno\. ?\d|score|jason schmidt|schmidt|visualplant/i;

const dir = path.join(import.meta.dirname, "..", "data");
const current = JSON.parse(fs.readFileSync(path.join(dir, "verticals", "ai.json"), "utf8"));
const weeks = fs.readdirSync(path.join(dir, "weekly")).filter((f) => f.endsWith(".json")).sort();
const everyone = new Map();
for (const w of weeks) for (const c of JSON.parse(fs.readFileSync(path.join(dir, "weekly", w), "utf8")).categories) for (const p of c.people) everyone.set(p.name, { p, cat: c.slug, current: false });
for (const c of current.categories) for (const p of c.people) everyone.set(p.name, { p, cat: c.slug, current: true });

let tooLong = 0, descLong = 0, bad = 0, empty = 0;
const titles = new Map();
for (const [name, { p, cat, current: cur }] of everyone) {
  const s = personSnippet(p, NOUN[cat], cur);
  if (s.title.length > TITLE_MAX) tooLong++;
  if (s.description.length > DESC_MAX) descLong++;
  if (BAD.test(s.title + " " + s.description)) { bad++; console.error("  wording:", name, s.title, "|", s.description); }
  if (!s.title.startsWith(name) || s.description.length < 40) empty++;
  titles.set(s.title, (titles.get(s.title) ?? 0) + 1);
}
assert(`every person (${everyone.size}) has a title within ${TITLE_MAX}`, tooLong === 0);
assert(`every description within ${DESC_MAX}`, descLong === 0);
assert("no availability, rank, score or personal-name wording", bad === 0);
assert("every title starts with the person and every description has substance", empty === 0);
assert("titles are unique", [...titles.values()].every((n) => n === 1));

const igor = personSnippet({ name: "Igor Babuschkin", role: "Co-founder and CEO", org: "River AI", why: "**He connects X with Y.** More." }, "engineers", true);
assert("current lister: pick wording", /Ella's pick/.test(igor.title) && /Ella's pick for AI engineers\.$/.test(igor.description));
const past = personSnippet({ name: "Matthew Barnett", role: "Senior Staff Software Engineer", org: "Google", why: "He links forecasting and building. More." }, "engineers", false);
assert("past lister is described as featured, not as a current pick", !/Ella's pick/.test(past.title + past.description) && /Featured by Ella/.test(past.description));
assert("markdown bold is stripped", !/\*/.test(igor.description));
const noWhy = personSnippet({ name: "A B", role: "Role", org: "Org", short: "Short line." }, "designers", true);
assert("falls back to the short line without a why", /Short line\./.test(noWhy.description));

const d = directorySnippet({ name: "Aarush Selvan", roleLine: "Product Manager, Intelligent UI", org: "OpenAI", overview: "Aarush Selvan is a product manager at OpenAI working on ChatGPT's Intelligent UI. His focus is knowing when the most helpful answer isn't text. Before OpenAI, he was a product manager at Google, where he started Gemini Deep Research and the Gemini Extensions platform." });
assert("directory title says directory, not pick", /directory/i.test(d.title) && !/pick/i.test(d.title + d.description) && d.title.length <= TITLE_MAX);
assert("directory description within limit", d.description.length <= DESC_MAX && d.description.length > 40);
assert("directory title keeps the role when it fits", /Product Manager/.test(d.title) && /directory/i.test(d.title));
const d2 = directorySnippet({ name: "Ayda Oz", roleLine: null, org: null, overview: null });
assert("directory with no data still has honest text", /directory/i.test(d2.description) && d2.title.includes("Ayda Oz"));

for (const c of current.categories) {
  const names = c.people.map((p) => p.name);
  const x = categoryDescription(["Five AI engineers to follow, chosen for how they shape frontier systems and get them shipped. Ella keeps this list short.", c.blurb, `Five AI ${NOUN[c.slug]} to follow, each sourced.`], names);
  assert(`list description within limit and names all five (${c.slug})`, x.length <= DESC_MAX && names.every((n) => x.includes(n)));
}

assert("walk-through slug parsed", walkThrough("a-walk-through-the-growth-list-2026-11-30")?.label === "Nov 30");
assert("other slugs are not walk-throughs", walkThrough("why-the-lists-stay-short") === null);
const wt = postSnippet({ slug: "a-walk-through-the-growth-list-2026-11-30", title: "A walk through the Growth list, November 30", excerpt: "Five new names on the Growth list, updated November 30: taking AI products to users, and, as Kristin Fracchia told TNW, selling to a second buyer that isn't human." }, "Growth", "growth marketers");
assert("walk-through title is built from the list", wt.title === "AI growth marketers to follow: Ella's Growth list, Nov 30" && wt.title.length <= TITLE_MAX);
assert("walk-through description trimmed gracefully", wt.description.length <= DESC_MAX && /[a-z.…]$/.test(wt.description));
const own = postSnippet({ slug: "x", title: "T", excerpt: "E.", metaTitle: "Custom – Ella" });
assert("an explicit metaTitle is kept verbatim", own.title === "Custom – Ella");
const plain = postSnippet({ slug: "why-the-lists-stay-short", title: "Why the lists stay short", excerpt: "Short." });
assert("other posts keep their title", plain.title === "Why the lists stay short" && !plain.custom);
assert("trimTo leaves short text alone and cuts at a boundary", trimTo("Short.", 50) === "Short." && trimTo("One two three four five six seven eight nine ten.", 30).length <= 30 && !/ $/.test(trimTo("One two three four five six seven eight nine ten.", 30)));

assert("a dot inside a word is not a sentence end", sentences("A thing. She founded Interface.house.").length === 2);
assert("trimmed text does not end on a dangling word", !/ (in|of|the|with)…$/.test(trimTo("The interface that rolled out with GPT-6 in October 2026 and shipped to everyone worldwide.", 52)));

process.exit(failed ? 1 : 0);
