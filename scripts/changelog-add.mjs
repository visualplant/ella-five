#!/usr/bin/env node
// Public feature and platform changelog (content/changelog.json, shown at /changelog).
// One release per day in America/Los_Angeles. Lists, blog posts and other editorial
// updates do not belong here.
// Run with: node --experimental-strip-types scripts/changelog-add.mjs <command> [options]
//
//   add      Add to a release (created if missing). Repeat flags to add several items at once.
//              --highlight "Title" "1-3 plain sentences: what changed for visitors and why it matters."
//              --change "Short line for a minor fix or touch."
//              --type new|improved|fixed   applies to the flags that follow it (default: improved)
//              --date YYYY-MM-DD           default: today in America/Los_Angeles
//              --file notes.json           or read {"highlights":[{type,title,text}],"changes":[{type,text}]}
//   deploy   Count one production deploy on the release (default today). Run by the release pipeline.
//   check    Exit 1 unless the release for --date (default today) exists and has at least one item,
//            and the whole file validates. Called for production deploys that include code changes.
//   has-code Exit 0 if the worktree has feature or platform changes since --base / CHANGELOG_BASE
//            (or the SHA in /workspace/ella/release-notes/last-prod-sha). Exit 1 if only editorial
//            content changed (lists, posts, portraits, about/profile text). Exit 2 on error.
//   redate   Move a release to another day (merging if that day exists): --from YYYY-MM-DD --to YYYY-MM-DD.
//            Use when a release previewed one day goes live on a later day.
//   draft    Print commit subjects since the last commit that touched content/changelog.json,
//            as raw material for writing entries. Never copy them in as-is: rewrite for visitors,
//            and leave out people's names, emails, secrets, internal paths and security details.
//            Skip list and other content-only commits; this is a feature and platform log.
//
// Example:
//   node --experimental-strip-types scripts/changelog-add.mjs add \
//     --type improved --highlight "Whole-word search" "Typing Igor finds Igor, not rigor." \
//     --type fixed --change "Search clears when the field closes."
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";
import { validateChangelog, CHANGE_TYPES, hasCodeChanges } from "../lib/changelog.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = process.env.CHANGELOG_FILE || path.join(ROOT, "content", "changelog.json");
const LAST_PROD = process.env.CHANGELOG_LAST_PROD || "/workspace/ella/release-notes/last-prod-sha";
const todayPT = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const die = (m, code = 1) => { console.error("changelog: " + m); process.exit(code); };
const load = () => JSON.parse(fs.readFileSync(FILE, "utf8"));
const save = (c) => {
  const errs = validateChangelog(c);
  if (errs.length) die(errs.join("; "));
  fs.writeFileSync(FILE, JSON.stringify(c, null, 2) + "\n");
};
const release = (c, date, create) => {
  let r = c.releases.find((x) => x.date === date);
  if (!r && create) { r = { date }; c.releases.push(r); c.releases.sort((a, b) => (a.date < b.date ? 1 : -1)); }
  return r;
};
const assertType = (t) => {
  if (t === "content") die("type \"content\" is not used; this is a feature and platform changelog");
  if (!CHANGE_TYPES.includes(t)) die(`--type must be one of ${CHANGE_TYPES.join(", ")}`);
};
const guardItems = (items, kind) => {
  for (const e of items) {
    if (e.type === "content") die(`${kind} must not use type "content"`);
    if (e.type && !CHANGE_TYPES.includes(e.type)) die(`bad type ${e.type} on ${kind}`);
  }
};

const GIT = process.env.CHANGELOG_GIT || ROOT;
const git = (...a) => execFileSync("git", a, { cwd: GIT, encoding: "utf8" }).trim();
const resolveBase = (base) => {
  if (base) return base;
  if (process.env.CHANGELOG_BASE) return process.env.CHANGELOG_BASE;
  if (fs.existsSync(LAST_PROD)) {
    const sha = fs.readFileSync(LAST_PROD, "utf8").trim().split(/\s+/)[0];
    if (sha) return sha;
  }
  return "";
};

const [cmd, ...argv] = process.argv.slice(2);
let date = todayPT(), type = "improved", file, from, to, base;
const highlights = [], changes = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--date") date = argv[++i];
  else if (a === "--type") { type = argv[++i]; assertType(type); }
  else if (a === "--highlight") { const title = argv[++i], text = argv[++i]; if (!title || !text) die("--highlight needs a title and a description"); highlights.push({ type, title, text }); }
  else if (a === "--change") { const text = argv[++i]; if (!text) die("--change needs text"); changes.push({ type, text }); }
  else if (a === "--file") file = argv[++i];
  else if (a === "--from") from = argv[++i];
  else if (a === "--to") to = argv[++i];
  else if (a === "--base") base = argv[++i];
  else die(`unknown option ${a}`);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) die("--date must be YYYY-MM-DD");

if (cmd === "add") {
  if (file) {
    const j = JSON.parse(fs.readFileSync(file, "utf8"));
    guardItems(j.highlights ?? [], "highlight");
    guardItems(j.changes ?? [], "change");
    highlights.push(...(j.highlights ?? []));
    changes.push(...(j.changes ?? []));
  }
  if (!highlights.length && !changes.length) die("nothing to add: pass --highlight, --change or --file");
  const c = load(), r = release(c, date, true);
  if (highlights.length) r.highlights = [...(r.highlights ?? []), ...highlights];
  if (changes.length) r.changes = [...(r.changes ?? []), ...changes];
  save(c);
  console.log(`changelog: ${date} now has ${r.highlights?.length ?? 0} highlights and ${r.changes?.length ?? 0} changes`);
} else if (cmd === "deploy") {
  const c = load(), r = release(c, date, false);
  if (!r) die(`no release for ${date}; add its highlights first`);
  r.deploys = (r.deploys ?? 0) + 1;
  save(c);
  console.log(`changelog: ${date} deploys = ${r.deploys}`);
} else if (cmd === "check") {
  const c = load(), errs = validateChangelog(c);
  if (errs.length) die(errs.join("; "));
  const r = release(c, date, false);
  if (!r || !((r.highlights?.length ?? 0) + (r.changes?.length ?? 0))) die(`no entry for ${date}. Add one before deploying: node --experimental-strip-types scripts/changelog-add.mjs add ...`);
  console.log(`changelog: ok, ${date} has ${r.highlights?.length ?? 0} highlights and ${r.changes?.length ?? 0} changes`);
} else if (cmd === "has-code") {
  const b = resolveBase(base);
  if (!b) die("has-code needs --base, CHANGELOG_BASE, or a SHA in " + LAST_PROD, 2);
  try { git("rev-parse", "--verify", b + "^{commit}"); }
  catch { die(`has-code: ${b} is not a commit in this worktree`, 2); }
  const files = git("diff", "--name-only", `${b}..HEAD`).split("\n").filter(Boolean);
  if (hasCodeChanges(files)) {
    console.log(`changelog: code changes since ${b.slice(0, 7)} (${files.filter((f) => hasCodeChanges([f])).length} files)`);
    process.exit(0);
  }
  console.log(`changelog: content-only since ${b.slice(0, 7)} (${files.length} files); no changelog entry required`);
  process.exit(1);
} else if (cmd === "redate") {
  if (!from || !to) die("redate needs --from and --to");
  const c = load(), r = release(c, from, false);
  if (!r) die(`no release for ${from}`);
  c.releases = c.releases.filter((x) => x !== r);
  const t = release(c, to, true);
  if (r.highlights?.length) t.highlights = [...(t.highlights ?? []), ...r.highlights];
  if (r.changes?.length) t.changes = [...(t.changes ?? []), ...r.changes];
  if (r.deploys) t.deploys = (t.deploys ?? 0) + r.deploys;
  if (c.since === from) c.since = c.releases.at(-1).date;
  save(c);
  console.log(`changelog: moved ${from} to ${to}`);
} else if (cmd === "draft") {
  const last = git("log", "-1", "--format=%H", "--", "content/changelog.json");
  const out = git("log", "--no-merges", "--format=%ad  %s", "--date=format:%Y-%m-%d", last ? `${last}..HEAD` : "HEAD");
  console.log(out || "(no commits since the last changelog update)");
} else {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n"));
  process.exit(cmd ? 1 : 0);
}
