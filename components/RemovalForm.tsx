"use client";

import { useEffect, useState } from "react";
import { parseEllaProfileUrl } from "@/lib/privacy-url";
import { isDirectoryRef } from "@/lib/privacy-ref";

type State = "idle" | "sending" | "ok" | "err";

export default function RemovalForm({ profiles }: { profiles: string[] }) {
  const allowed = new Set(profiles);
  const [state, setState] = useState<State>("idle");
  const [msg, setMsg] = useState("");
  const [started, setStarted] = useState("");

  useEffect(() => {
    setStarted(String(Date.now()));
  }, []);

  function clientError(email: string, name: string, url: string): string | null {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return "Please enter a valid email address.";
    }
    if (!name || name.length > 200) {
      return "Please enter the person’s name.";
    }
    const parsed = parseEllaProfileUrl(url);
    if (parsed) {
      if (!allowed.has(parsed.path)) return "I couldn’t find that profile on the site.";
    } else if (!isDirectoryRef(url)) {
      return "Use a full Ella profile URL, a Directory page on this site, or the GitHub or LinkedIn link from the listing.";
    }
    return null;
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") || "").trim().toLowerCase();
    const name = String(data.get("name") || "").trim();
    const url = String(data.get("url") || "").trim();
    const err = clientError(email, name, url);
    if (err) {
      setState("err");
      setMsg(err);
      return;
    }
    setState("sending");
    setMsg("");
    try {
      const r = await fetch("/api/privacy/remove", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          name,
          url,
          website: String(data.get("website") || ""),
          started: String(data.get("started") || started),
        }),
      });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.ok) {
        setState("ok");
        setMsg("");
        form.reset();
        return;
      }
      setState("err");
      setMsg(typeof j?.error === "string" ? j.error : "I couldn’t send that just now. Please email ella@ellafive.com.");
    } catch {
      setState("err");
      setMsg("I couldn’t send that just now. Please email ella@ellafive.com.");
    }
  }

  if (state === "ok") {
    return (
      <p className="privacy-done">I’ve received your request. I respect your privacy, and I’ll take action promptly!</p>
    );
  }

  return (
    <form className="privacy-form" onSubmit={submit} noValidate>
      <div className="rs-field">
        <label htmlFor="privacy-email">Your email</label>
        <input id="privacy-email" name="email" type="email" autoComplete="email" required maxLength={254} />
      </div>
      <div className="rs-field">
        <label htmlFor="privacy-name">Name</label>
        <input id="privacy-name" name="name" type="text" autoComplete="name" required maxLength={200} />
      </div>
      <div className="rs-field">
        <label htmlFor="privacy-url">Profile or listing</label>
        <input
          id="privacy-url"
          name="url"
          type="url"
          inputMode="url"
          required
          maxLength={500}
          placeholder="https://ellafive.com/design/example or a GitHub or LinkedIn link"
        />
      </div>
      <div className="sr" aria-hidden="true">
        <label htmlFor="privacy-website">Leave this blank</label>
        <input id="privacy-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="started" value={started} />
      {state === "err" && msg && (
        <p className="privacy-err" role="alert">
          {msg}
        </p>
      )}
      <p>
        <button type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Send request"}
        </button>
      </p>
    </form>
  );
}
