// Search matching: whole words and word prefixes only, never the middle of a word.
import { toDirHits, rankMatch, mentionMatch, rankItems, foldText, isOperativeToken, nameRoleOrgFilter, mentionFilter, searchFilter } from "../lib/search-query.ts";

let failed = 0;
function assert(name, cond) {
  if (!cond) { failed++; console.error("FAIL", name); } else { console.log("ok  ", name); }
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const igor = { name: "Igor Babuschkin", org: "Babuschkin Ventures", role: "Founder" };
const rigorCo = { name: "Dana Reyes", org: "Rigor Labs", role: "Head of Rigorous Evaluation" };
const zoe = { name: "Zoë Hitzig", org: "OpenAI", role: "Research Scientist" };
const sam = { name: "Sam Altman", org: "OpenAI", role: "CEO" };
const jose = { name: "José Álvarez", org: "Société Générale", role: "Machine Learning Lead" };
const openAiWatcher = { name: "Priya Natarajan", org: "Anthropic", role: "Policy lead, formerly at OpenAI" };

// Names
assert("Igor matches Igor", rankMatch(igor, "Igor") !== null);
assert("Igor never matches rigor in org", rankMatch(rigorCo, "Igor") === null);
assert("igor never matches rigorous in role", rankMatch({ name: "A B", role: "Rigorous reviewer" }, "igor") === null);
assert("typing prefix: Ig is not ready (min 3)", rankMatch(igor, "Ig") === null);
assert("typing prefix: Igo", rankMatch(igor, "Igo") !== null);
assert("typing prefix: Igor B", rankMatch(igor, "Igor B") !== null);
assert("surname prefix", rankMatch(igor, "babus") !== null);
assert("middle of a word never matches", rankMatch(igor, "buschkin") === null);
assert("end of a word never matches", rankMatch(sam, "tman") === null);
assert("case insensitive", rankMatch(igor, "IGOR") !== null);

// Accents
assert("accent folded in query: Zoe finds Zoë", rankMatch(zoe, "Zoe") !== null);
assert("accent in query: Zoë finds Zoë", rankMatch(zoe, "Zoë") !== null);
assert("accent: Jose finds José", rankMatch(jose, "jose alvarez") === 0);
assert("accent: Societe finds Société", rankMatch(jose, "societe") === 4);
assert("foldText ø/ß", foldText("Søren Straße") === "soren strasse");
assert("foldText punctuation", foldText("O'Brien-Smith, Inc.") === "o brien smith inc");

// Company names and rank order
assert("exact name is rank 0", rankMatch(sam, "sam altman") === 0);
assert("name start is rank 1", rankMatch(sam, "sam al") === 1);
assert("surname word is rank 2", rankMatch(sam, "altman") === 2);
assert("exact org is rank 3", rankMatch(sam, "openai") === 3);
assert("org prefix is rank 4", rankMatch(sam, "openai") !== null && rankMatch({ ...sam, org: "OpenAI Foundation" }, "openai") === 4);
assert("role word is rank 5", rankMatch(zoe, "scientist") === 5);
assert("Rigor Labs company matches rigor", rankMatch(rigorCo, "rigor") === 4);
assert("mixed name + org words", rankMatch(zoe, "zoe openai") === 4);
assert("category counts only when asked", rankMatch({ name: "A B", categories: ["Design"] }, "design") === null && rankMatch({ name: "A B", categories: ["Design"] }, "design", { categories: true }) === 5);

const ranked = rankItems([openAiWatcher, zoe, { name: "OpenAI Ops", org: "Other" }, sam, igor], "openai", (x) => x, {});
assert("names, then orgs, then role", eq(ranked.map((x) => x.name), ["OpenAI Ops", "Zoë Hitzig", "Sam Altman", "Priya Natarajan"]));
const igorRank = rankItems([rigorCo, igor], "igor", (x) => x);
assert("Igor query returns Igor only", eq(igorRank.map((x) => x.name), ["Igor Babuschkin"]));
const stable = rankItems([{ name: "Bo Zed" }, { name: "Bo Alf" }], "bo", (x) => x);
assert("min query length still applies", stable.length === 0);
assert("equal ranks keep list order", eq(rankItems([{ name: "Bob Zed" }, { name: "Bob Alf" }], "bob", (x) => x).map((x) => x.name), ["Bob Zed", "Bob Alf"]));

// Mentioned in: whole words only
assert("rigor text does not mention Igor", !mentionMatch(["Known for scientific rigor and care"], "Igor"));
assert("rigorous text does not mention Igor", !mentionMatch(["A rigorous approach"], "igor"));
assert("whole word mentions", mentionMatch(["Worked with Igor on Grok"], "Igor"));
assert("whole word is case insensitive", mentionMatch(["worked with IGOR on grok"], "igor"));
assert("possessive and punctuation", mentionMatch(["Igor's team, led by Igor."], "igor"));
assert("accents in prose", mentionMatch(["Mentored by Zoë Hitzig"], "zoe hitzig"));
assert("prefix is not enough in prose", !mentionMatch(["Built Grokipedia"], "grok"));
assert("not a prefix of a longer word", !mentionMatch(["Igors and others"], "igor"));
assert("all words must appear", !mentionMatch(["Worked with Igor"], "igor babuschkin") && mentionMatch(["Igor Babuschkin left xAI"], "igor babuschkin"));
assert("stopword-only query matches nothing", !mentionMatch(["This is the one"], "the") && !mentionMatch(["for the people"], "for the"));
assert("stopwords in a longer query are ignored", mentionMatch(["Leads inference at xAI"], "the inference"));
assert("short tokens are not operative", !isOperativeToken("ai") && !isOperativeToken("of") && isOperativeToken("xai") && !isOperativeToken("the"));
assert("empty or missing text", !mentionMatch([], "igor") && !mentionMatch(undefined, "igor"));
assert("below min length", !mentionMatch(["Igor"], "ig"));

// Old helper names keep working and are word based now
assert("nameRoleOrgFilter whole-word", nameRoleOrgFilter(igor, "igor") && !nameRoleOrgFilter(rigorCo, "igor"));
assert("mentionFilter whole-word", mentionFilter({ mentions: ["Igor wrote this"] }, "igor") && !mentionFilter({ mentions: ["rigor"] }, "igor"));
assert("searchFilter ignores the id", !searchFilter({ value: "list:igor-babuschkin", label: "Dana Reyes" }, "list") && searchFilter({ value: "x", label: "Igor B" }, "igo"));

// Directory people: published, never on a list; found by name, org or role like everyone else
const dirRows = [
  { slug: "aarush-selvan", full_name: "Aarush Selvan", role_line: "Product Manager, Intelligent UI", org: "OpenAI" },
  { slug: "ayda-oz", full_name: "Ayda Oz", role_line: "Design Engineer", org: "OpenAI" },
  { slug: "igor-babuschkin", full_name: "Igor Babuschkin", role_line: "Founder", org: null },
  { slug: "dana-reyes", full_name: "Dana Reyes", role_line: null, org: null },
  { slug: "Bad Slug!", full_name: "Bad Slug", role_line: null, org: null },
  { slug: "no-name", full_name: "  ", role_line: null, org: null },
];
const listedNow = { slugs: new Set(["igor-babuschkin"]), names: new Set(["dana reyes"]) };
const dirHits = toDirHits(dirRows, listedNow);
const dirField = (h) => ({ name: h.name, org: h.org, role: h.role });
assert("directory: listers and same-name people are left out", dirHits.map((h) => h.id).join() === "dir:aarush-selvan,dir:ayda-oz");
assert("directory: bad slugs and empty names are skipped", !dirHits.some((h) => /bad|no-name/.test(h.id)));
assert("directory: links to /people/<slug>", dirHits[0].href === "/people/aarush-selvan");
assert("directory: secondary is role and org, no extra copy", dirHits[0].secondary === "Product Manager, Intelligent UI \u00b7 OpenAI" && dirHits[1].secondary === "Design Engineer \u00b7 OpenAI");
assert("directory: full name finds Aarush Selvan", eq(rankItems(dirHits, "Aarush Selvan", dirField).map((h) => h.id), ["dir:aarush-selvan"]));
assert("directory: first name prefix finds Aarush", eq(rankItems(dirHits, "aarush", dirField).map((h) => h.id), ["dir:aarush-selvan"]));
assert("directory: Ayda Oz found", eq(rankItems(dirHits, "Ayda Oz", dirField).map((h) => h.id), ["dir:ayda-oz"]));
assert("directory: org finds both, names stay whole-word", rankItems(dirHits, "openai", dirField).length === 2 && rankItems(dirHits, "rush", dirField).length === 0);
assert("directory: no rows or null gives nothing", toDirHits([], listedNow).length === 0 && toDirHits(null, listedNow).length === 0);

if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
console.log("\nall passed");
