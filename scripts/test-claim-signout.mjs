// Unit checks for claim sign-out: cookie clear attributes, no-store, 303 to /claim.
// Uses a dummy secret only. Never prints cookie values or secrets.
import { authorizeUrl, CLAIM_NO_STORE, SESSION_COOKIE, VERIFIER_COOKIE, clearClaimSessionCookies, readIdentity, setClaimSessionCookie, signIdentity, signOutResponse } from "../lib/dir/oauth.ts";

const fail = (msg) => { console.error("FAIL:", msg); process.exitCode = 1; };
const ok = (msg) => console.log("ok:", msg);

process.env.SUBSCRIBE_SECRET = "unit-test-secret-not-used-elsewhere";

// 1. A minted session cookie is readable, then rejected once expired (ttl 0 after a tick).
const token = signIdentity({ provider: "github", subject: "user-1", login: "example", name: "Example" }, 60_000);
const id = readIdentity(`${SESSION_COOKIE}=${encodeURIComponent(token)}`);
if (!id || id.login !== "example" || id.provider !== "github") fail("signed session should be readable");
else ok("minted test session reads back");
const expired = signIdentity({ provider: "github", subject: "user-1", login: "example", name: "Example" }, -1);
if (readIdentity(`${SESSION_COOKIE}=${encodeURIComponent(expired)}`)) fail("expired session should be rejected");
else ok("expired session is rejected");
if (readIdentity(`${SESSION_COOKIE}=`)) fail("empty cookie should be null");
else ok("empty session cookie is ignored");

// 2. set + clear attributes
const setRes = new Response();
setClaimSessionCookie(setRes, token);
const setHeader = setRes.headers.getSetCookie?.() || [];
const setLine = setHeader.find((c) => c.startsWith(`${SESSION_COOKIE}=`)) || "";
const setAttrs = setLine.split(";").slice(1).map((s) => s.trim().toLowerCase());
for (const need of ["path=/", "httponly", "secure", "samesite=lax", "max-age=3600"]) {
  if (!setAttrs.includes(need)) fail(`set cookie missing ${need}`);
}
if (setAttrs.includes("path=/")) ok("session cookie set with Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600");

// 3. sign-out on ellafive.com
const req = new Request("https://ellafive.com/api/directory/claim/signout", {
  method: "POST",
  headers: { host: "ellafive.com", "x-forwarded-proto": "https" },
});
const res = signOutResponse(req);
if (res.status !== 303) fail(`expected 303, got ${res.status}`);
else ok("sign-out returns 303");
const loc = res.headers.get("location") || "";
if (loc !== "https://ellafive.com/claim?signedout=1") fail(`location was ${loc}`);
else ok("Location is /claim?signedout=1 on the same origin");
if ((res.headers.get("cache-control") || "") !== CLAIM_NO_STORE) fail(`cache-control: ${res.headers.get("cache-control")}`);
else ok("Cache-Control is private no-store");
if ((res.headers.get("pragma") || "") !== "no-cache") fail("missing Pragma: no-cache");
else ok("Pragma: no-cache");

const clears = res.headers.getSetCookie?.() || [];
const names = new Set(clears.map((c) => c.split("=")[0]));
if (!names.has(SESSION_COOKIE) || !names.has(VERIFIER_COOKIE)) fail(`cleared names: ${[...names].join(",")}`);
else ok("clears ella_claim_id and ella_claim_pkce");

const emptyValues = clears.every((c) => {
  const pair = c.split(";", 1)[0];
  const val = pair.slice(pair.indexOf("=") + 1);
  return val === "";
});
if (!emptyValues) fail("a clear cookie had a non-empty value");
else ok("all cleared cookies have empty values");

const hostOnlySession = clears.find((c) => c.startsWith(`${SESSION_COOKIE}=; Path=/;`) && !c.includes("Domain="));
if (!hostOnlySession) fail("missing host-only Path=/ clear for session cookie");
else {
  const attrs = hostOnlySession.split(";").slice(1).map((s) => s.trim().toLowerCase());
  for (const need of ["path=/", "httponly", "secure", "samesite=lax", "max-age=0"]) {
    if (!attrs.includes(need)) fail(`host-only clear missing ${need}`);
  }
  if (!attrs.some((a) => a.startsWith("expires="))) fail("host-only clear missing Expires");
  else ok("host-only session clear matches set attrs plus Max-Age=0 and Expires");
}

const needed = [
  [`${SESSION_COOKIE}=; Path=/;`, false, "session Path=/ host-only"],
  [`${SESSION_COOKIE}=; Path=/; Domain=ellafive.com;`, true, "session Path=/ Domain=ellafive.com"],
  [`${SESSION_COOKIE}=; Path=/; Domain=.ellafive.com;`, true, "session Path=/ Domain=.ellafive.com"],
  [`${SESSION_COOKIE}=; Path=/api/directory/claim;`, false, "session Path=/api/directory/claim host-only"],
  [`${VERIFIER_COOKIE}=; Path=/api/directory/claim;`, false, "pkce Path=/api/directory/claim host-only"],
  [`${VERIFIER_COOKIE}=; Path=/;`, false, "pkce Path=/ host-only"],
];
for (const [prefix, hasDomain, label] of needed) {
  const found = clears.some((c) => c.startsWith(prefix) && (hasDomain || !c.includes("Domain=")));
  if (!found) fail(`missing clear: ${label}`);
  else ok(`clears ${label}`);
}

// 4. www host also clears the parent domain
const www = signOutResponse(new Request("https://www.ellafive.com/api/directory/claim/signout", {
  method: "POST",
  headers: { host: "www.ellafive.com", "x-forwarded-proto": "https" },
}));
const wwwClears = www.headers.getSetCookie?.() || [];
if (!wwwClears.some((c) => c.includes("Domain=ellafive.com") || c.includes("Domain=.ellafive.com"))) fail("www host should also clear parent domain");
else ok("www host also clears Domain=ellafive.com variants");

// 5. GitHub sign-in forces the account chooser; LinkedIn is untouched
process.env.SUPABASE_URL = "https://example.supabase.co";
const gh = new URL(authorizeUrl("github", "https://ellafive.com/api/directory/claim/callback?provider=github", "chal"));
if (gh.searchParams.get("prompt") !== "select_account") fail("github authorize URL must carry prompt=select_account");
else ok("GitHub authorize URL carries prompt=select_account");
if (gh.searchParams.get("provider") !== "github" || gh.searchParams.get("code_challenge_method") !== "s256") fail("github authorize URL lost PKCE params");
else ok("GitHub authorize URL keeps provider and PKCE params");
const li = new URL(authorizeUrl("linkedin_oidc", "https://ellafive.com/cb", "chal"));
if (li.searchParams.has("prompt")) fail("linkedin authorize URL should not carry prompt");
else ok("LinkedIn authorize URL unchanged (no prompt)");

if (process.exitCode) {
  console.error("claim sign-out tests failed");
  process.exit(1);
}
console.log("all claim sign-out tests passed");
