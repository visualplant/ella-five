// Directory-page CTAs: encoding, and only for people never on a list or Rising Stars.
import { directoryPersonCtas, isListedOrRising } from "../lib/search-query.ts";

let failed = 0;
function assert(name, cond) {
  if (!cond) { failed++; console.error("FAIL", name); } else console.log("ok  ", name);
}

const aarush = directoryPersonCtas("Aarush Selvan");
assert("suggest uses + for spaces and suggest=1", aarush.suggestHref === "/people?q=Aarush+Selvan&suggest=1");
assert("claim uses percent-encoding for spaces", aarush.claimHref === "/claim?name=Aarush%20Selvan");
assert("hrefs are relative", aarush.suggestHref.startsWith("/") && aarush.claimHref.startsWith("/") && !/https?:|ellafive|vercel/.test(aarush.suggestHref + aarush.claimHref));
assert("Elon Musk encodings as specified", directoryPersonCtas("Elon Musk").suggestHref === "/people?q=Elon+Musk&suggest=1" && directoryPersonCtas("Elon Musk").claimHref === "/claim?name=Elon%20Musk");

const listed = new Map([
  ["igor-babuschkin", { slug: "igor-babuschkin", p: { name: "Igor Babuschkin" } }],
]);
const rising = [{ slug: "some-rising", name: "Some Rising" }];
assert("directory-only person can show the links", !isListedOrRising("aarush-selvan", "Aarush Selvan", listed, rising));
assert("a lister, by slug, does not", isListedOrRising("igor-babuschkin", "Igor Babuschkin", listed, rising));
assert("a lister, by name, does not", isListedOrRising("igor-other", "Igor Babuschkin", listed, rising));
assert("a Rising Star, by slug, does not", isListedOrRising("some-rising", "Someone Else", listed, rising));
assert("a Rising Star, by name, does not", isListedOrRising("other-slug", "Some Rising", listed, rising));

if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
console.log("\nall passed");
