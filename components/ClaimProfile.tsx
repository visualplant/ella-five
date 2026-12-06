"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { demoState, type DemoKey } from "@/lib/dir/claim-demo";

type Claim = {
  id: string;
  name: string;
  role: string | null;
  org: string | null;
  bio: string | null;
  links: string[];
  token: string;
  signedInWith: string | null;
  login: string | null;
  siteVerified: string | null;
  status: "unverified" | "verified" | "approved" | "rejected";
};
type State = {
  providers: { id: string; label: string }[];
  identity: { provider: string; login: string | null; name: string | null } | null;
  claim: Claim | null;
};

const ERRORS: Record<string, string> = {
  name: "Please enter your first and last name.",
  signin: "Sign-in didn't finish. Please try again.",
  unavailable: "That sign-in isn't available yet.",
  provider: "That sign-in isn't available yet.",
  rate_limited: "Too many tries. Please wait a little and try again.",
};
const STORE = "ella_claim";

export default function ClaimProfile({ initialName, demoKey = null }: { initialName: string; demoKey?: DemoKey | null }) {
  const demo = demoKey ? demoState(demoKey) : null;
  const [st, setSt] = useState<State | null>(demo ? { providers: demo.providers, identity: demo.identity, claim: demo.claim } : null);
  const [ids, setIds] = useState<{ c: string; k: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [signedOut, setSignedOut] = useState(false);
  const seed = demo?.claim;
  const [f, setF] = useState({
    name: initialName || seed?.name || demo?.identity?.name || "",
    role: seed?.role || "",
    org: seed?.org || "",
    links: seed?.links.join("\n") || "",
    bio: seed?.bio || "",
  });

  useEffect(() => {
    if (demoKey) return; // Preview walkthrough: no network, no writes.
    const p = new URLSearchParams(window.location.search);
    const err = p.get("error");
    if (err) setMsg(ERRORS[err] || ERRORS.signin);
    let saved: { c: string; k: string } | null = null;
    try { saved = JSON.parse(localStorage.getItem(STORE) || "null"); } catch {}
    if (p.get("signedout")) {
      // Back from sign-out: forget any claim kept on this device too.
      setSignedOut(true);
      try { localStorage.removeItem(STORE); } catch {}
      saved = null;
    } else if (saved?.c && saved?.k) setIds(saved);
    const qs = saved?.c ? `?c=${encodeURIComponent(saved.c)}&k=${encodeURIComponent(saved.k)}` : "";
    fetch(`/api/directory/claim${qs}`, { cache: "no-store", credentials: "include" })
      .then((r) => r.json())
      .then((j: State) => {
        setSt(j);
        if (j.claim) setF({ name: j.claim.name, role: j.claim.role || "", org: j.claim.org || "", bio: j.claim.bio || "", links: j.claim.links.join("\n") });
        else if (j.identity?.name && !initialName) setF((x) => ({ ...x, name: j.identity!.name! }));
      })
      .catch(() => setSt({ providers: [], identity: null, claim: null }));
  }, [initialName, demoKey]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (demoKey) { window.location.href = "/claim?demo=pending"; return; }
    setBusy(true);
    setMsg("");
    const r = await fetch("/api/directory/claim", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...f, links: f.links.split(/\s+/).filter(Boolean) }),
    }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!j.ok) return setMsg(ERRORS[j.error] || "Something went wrong. Please try again.");
    const next = { c: j.id, k: j.key };
    setIds(next);
    try { localStorage.setItem(STORE, JSON.stringify(next)); } catch {}
    setSt((s) => (s ? { ...s, claim: j.claim } : s));
    setEditing(false);
  }

  async function checkSite() {
    if (demoKey) {
      setMsg("Found it. Your site is linked to your listing.");
      setSt((s) => (s && s.claim ? { ...s, claim: { ...s.claim, siteVerified: "https://example.com" } } : s));
      return;
    }
    if (!ids) return;
    setBusy(true);
    setMsg("");
    const r = await fetch("/api/directory/claim/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(ids) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (j.claim) setSt((s) => (s ? { ...s, claim: j.claim } : s));
    setMsg(j.found ? "Found it. Your site is linked to your listing." : j.error === "rate_limited" ? "Give it a few seconds, then try again." : "We didn't find the tag yet. It can take a minute to show up after you publish.");
  }

  function onSignOut(e: React.FormEvent) {
    if (demoKey) { e.preventDefault(); window.location.href = "/claim?demo=signed-out"; return; }
    try { localStorage.removeItem(STORE); } catch {}
  }

  const signOutForm = (
    <form id="ella-claim-signout" method="POST" action="/api/directory/claim/signout" hidden onSubmit={onSignOut} />
  );

  if (!st) return <p className="sub-fine" role="status">Loading…</p>;
  const c = st.claim;

  if (c && !editing) {
    return (
      <div className="dir-claim">
        <p className="dir-status" data-ok={c.status === "approved" || undefined}>
          {c.status === "approved" ? "Your Directory listing is live."
            : c.status === "rejected" ? "Ella didn't approve this listing."
            : st.identity ? `Signed in with ${c.signedInWith}${c.login ? ` as @${c.login}` : ""}. Ella will review your listing before it appears.`
            : "Ella will review your listing before it appears."}
        </p>
        <div className="dir-card">
          <h2>{c.name}</h2>
          {(c.role || c.org) && <p className="dir-role">{[c.role, c.org].filter(Boolean).join(" · ")}</p>}
          {c.bio && <p className="dir-quote">{c.bio}</p>}
        </div>
        {!c.siteVerified && c.status !== "rejected" && (
          <>
            <h2 className="dir-h2">Optional: link your own site</h2>
            <p className="dir-p">Add this tag to your site's homepage, or put the token alone in a file at <code>/.well-known/ella-verification.txt</code>:</p>
            <code className="dir-code">{`<meta name="ella-verification" content="${c.token}">`}</code>
            <p><button type="button" className="dir-quiet" disabled={busy} onClick={checkSite}>{busy ? "Checking…" : "Check my site"}</button></p>
          </>
        )}
        {st.identity && c.status !== "rejected" && <p><button type="button" className="dir-quiet" onClick={() => setEditing(true)}>Edit my listing</button></p>}
        {(st.identity || c) && (
          <>
            {signOutForm}
            <p className="sub-fine">
              <button type="submit" className="dir-link" form="ella-claim-signout">Sign out</button>
            </p>
          </>
        )}
        {msg && <p className="sub-fine" role="status">{msg}</p>}
        <p className="sub-fine">A Directory listing is in your own words. It is not a place on Ella's lists.</p>
      </div>
    );
  }

  if (!st.identity) {
    return (
      <div className="dir-claim">
        {signedOut && <p className="dir-status" role="status">You're signed out of Ella. This doesn't sign you out of GitHub or LinkedIn.</p>}
        {st.providers.length ? (
          <div className="dir-signin">
            {st.providers.map((p) => (
              <a key={p.id} className="dir-btn" href={demoKey ? "/claim?demo=form" : `/api/directory/claim/start?provider=${p.id}`}>Continue with {p.label}</a>
            ))}
          </div>
        ) : (
          <p className="dir-status">Sign-in isn't available yet.</p>
        )}
        <p className="sub-fine">We only use your sign-in to confirm it's you. <Link href="/privacy">We don't post anything or keep your email.</Link></p>
        {msg && <p className="sub-fine" role="alert">{msg}</p>}
      </div>
    );
  }

  return (
    <>
    {signOutForm}
    <form className="dir-form" onSubmit={save}>
      <p className="sub-fine">
        Signed in with {st.identity.provider}{st.identity.login ? ` as @${st.identity.login}` : ""}.{" "}
        <button type="submit" className="dir-link" form="ella-claim-signout">Sign out</button>
      </p>
      <label className="dir-label"><span>Your name</span><input value={f.name} onChange={set("name")} required minLength={3} maxLength={80} autoComplete="name" /></label>
      <div className="dir-pair">
        <label className="dir-label"><span>Role</span><input value={f.role} onChange={set("role")} maxLength={80} autoComplete="organization-title" /></label>
        <label className="dir-label"><span>Organization</span><input value={f.org} onChange={set("org")} maxLength={80} autoComplete="organization" /></label>
      </div>
      <label className="dir-label"><span>Your links <em>(your site, LinkedIn or X; one per line)</em></span>
        <textarea value={f.links} onChange={set("links")} rows={3} maxLength={1500} placeholder="https://" /></label>
      <label className="dir-label"><span>A short bio <em>(up to 300 characters)</em></span>
        <textarea value={f.bio} onChange={set("bio")} rows={3} maxLength={300} /></label>
      <button type="submit" disabled={busy}>{busy ? "Saving…" : "Send to Ella for review"}</button>
      {msg && <p className="sub-fine" role="alert">{msg}</p>}
    </form>
    </>
  );
}
