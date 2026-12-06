// Changelog data: schema, calendar math, privacy guard, and the changelog-add.mjs CLI on a temp copy.
import fs from "fs";
import os from "os";
import path from "path";
import { execFileSync } from "child_process";
import { validateChangelog, calendar, stats, releaseItems, isContentPath, hasCodeChanges, CHANGE_TYPES } from "../lib/changelog.ts";
import { formatShort, weekMonthLabels } from "../lib/changelog-format.ts";

let failed = 0;
const assert = (name, cond) => { if (!cond) { failed++; console.error("FAIL", name); } else console.log("ok  ", name); };
const raw = fs.readFileSync("content/changelog.json", "utf8");
const c = JSON.parse(raw);

assert("short date is MM.DD.YYYY", formatShort("2026-12-04") === "12.04.2026");
assert("changelog validates", validateChangelog(c).length === 0);
assert("starts at the first release", c.releases.at(-1).date === c.since);
assert("every highlight has 1-3 sentences", c.releases.every((r) => (r.highlights ?? []).every((h) => { const n = h.text.split(/(?<=[.!?])\s+(?=[A-Z0-9])/).length; return n >= 1 && n <= 3; })));
const weeks = calendar(c, "2026-12-06");
const total = weeks.reduce((n, w) => n + w.total, 0);
assert("calendar counts every item", total === stats(c).changes);
assert("calendar weeks start on Monday", weeks.every((w) => new Date(w.start + "T00:00:00Z").getUTCDay() === 1));
assert("calendar runs through today", weeks.flatMap((w) => w.days).some((d) => d && d.date === "2026-12-06"));
const months = weekMonthLabels(weeks);
assert("month labels include Oct, Nov and Dec", months.includes("Oct") && months.includes("Nov") && months.includes("Dec"));
assert("Dec labels the week that contains Dec 1, even mid-column", months[weeks.findIndex((w) => w.days.some((d) => d && d.date === "2026-12-01"))] === "Dec");
assert("release days in calendar match releases", weeks.flatMap((w) => w.days).filter((d) => d && d.count).length === c.releases.length);
assert("items helper", releaseItems(c.releases[0]).length === (c.releases[0].highlights?.length ?? 0) + (c.releases[0].changes?.length ?? 0));

assert("no content type in types", !CHANGE_TYPES.includes("content"));
assert("no content type in data", !c.releases.some((r) => releaseItems(r).some((e) => e.type === "content")));
assert("validator rejects content type", validateChangelog({ since: "2026-01-01", releases: [{ date: "2026-01-01", changes: [{ type: "content", text: "a post" }] }] }).length > 0);
assert("lists and posts are content paths", isContentPath("data/weekly/2026-12-06.json") && isContentPath("content/blog/hello.md") && isContentPath("content/about.md"));
assert("app and lib are code paths", !isContentPath("app/changelog/page.tsx") && !isContentPath("lib/search-query.ts"));
assert("content-only tree has no code", !hasCodeChanges(["data/weekly/2026-12-06.json", "content/rising-stars.json", "public/media/x.webp"]));
assert("mixed tree has code", hasCodeChanges(["data/weekly/2026-12-06.json", "lib/search-query.ts"]));


// Privacy: nothing that looks like an email, a secret name, an internal path, or the founder's name.
const bad = [/@[a-z0-9-]+\.[a-z]/i, /\bjason\b/i, /schmidt/i, /\/workspace|\/home\/|\.env\b/i, /[A-Z]+_(API_)?(KEY|TOKEN|SECRET|JSON)\b/, /\b(dpl|prj)_[A-Za-z0-9]+/, /\b[0-9a-f]{7,40}\b/];
for (const re of bad) assert(`no match for ${re}`, !re.test(raw));

assert("validator rejects out-of-order dates", validateChangelog({ since: "2026-01-01", releases: [{ date: "2026-01-01", changes: [{ type: "fixed", text: "a" }] }, { date: "2026-01-02", changes: [{ type: "fixed", text: "b" }] }] }).length > 0);
assert("validator rejects untitled highlight", validateChangelog({ since: "2026-01-01", releases: [{ date: "2026-01-01", highlights: [{ type: "new", title: "", text: "x" }] }] }).length > 0);

// CLI on a temp copy
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "cl-")), "changelog.json");
fs.writeFileSync(tmp, raw);
const run = (...a) => execFileSync(process.execPath, ["--experimental-strip-types", "scripts/changelog-add.mjs", ...a], { env: { ...process.env, CHANGELOG_FILE: tmp }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
run("add", "--date", "2099-01-02", "--type", "new", "--highlight", "A test feature", "It does a thing. It matters.", "--type", "fixed", "--change", "A small fix.");
let t = JSON.parse(fs.readFileSync(tmp, "utf8"));
assert("add creates a newest-first release", t.releases[0].date === "2099-01-02" && t.releases[0].highlights[0].type === "new" && t.releases[0].changes[0].type === "fixed");
run("deploy", "--date", "2099-01-02"); run("deploy", "--date", "2099-01-02");
t = JSON.parse(fs.readFileSync(tmp, "utf8"));
assert("deploy counts", t.releases[0].deploys === 2);
assert("check passes for a dated release", /ok/.test(run("check", "--date", "2099-01-02")));
let threw = false; try { run("check", "--date", "2099-01-03"); } catch { threw = true; }
assert("check fails without an entry", threw);
threw = false; try { run("deploy", "--date", "2099-01-03"); } catch { threw = true; }
assert("deploy refuses a missing release", threw);

run("redate", "--from", "2099-01-02", "--to", "2099-01-05");
t = JSON.parse(fs.readFileSync(tmp, "utf8"));
assert("redate moves a release", t.releases[0].date === "2099-01-05" && t.releases[0].deploys === 2 && !t.releases.some((r) => r.date === "2099-01-02"));
threw = false; try { run("add", "--date", "2099-01-06", "--type", "content", "--change", "A post."); } catch { threw = true; }
assert("add rejects type content", threw);

const repo = fs.mkdtempSync(path.join(os.tmpdir(), "cl-git-"));
const git = (...a) => execFileSync("git", ["-C", repo, ...a], { encoding: "utf8" });
git("init", "-q"); git("config", "user.email", "dev@example.com"); git("config", "user.name", "Dev");
fs.mkdirSync(path.join(repo, "data/weekly"), { recursive: true });
fs.writeFileSync(path.join(repo, "data/weekly/a.json"), "{}\n");
git("add", "."); git("commit", "-q", "-m", "base");
const base = git("rev-parse", "HEAD").trim();
fs.writeFileSync(path.join(repo, "data/weekly/b.json"), "{}\n");
git("add", "."); git("commit", "-q", "-m", "lists only");
const runGit = (...a) => execFileSync(process.execPath, ["--experimental-strip-types", "scripts/changelog-add.mjs", ...a], { env: { ...process.env, CHANGELOG_FILE: tmp, CHANGELOG_GIT: repo }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
let codeOnly = 0; try { runGit("has-code", "--base", base); } catch (e) { codeOnly = e.status; }
assert("has-code is content-only for list files", codeOnly === 1);
fs.mkdirSync(path.join(repo, "lib"), { recursive: true });
fs.writeFileSync(path.join(repo, "lib/x.ts"), "export {}\n");
git("add", "."); git("commit", "-q", "-m", "code");
assert("has-code is 0 when lib changes", /code changes/.test(runGit("has-code", "--base", base)));

if (failed) { console.error(`${failed} failed`); process.exit(1); }
console.log("all changelog tests passed");
