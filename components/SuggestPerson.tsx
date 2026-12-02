"use client";
import { useState } from "react";

export default function SuggestPerson({ initialName, query }: { initialName: string; query: string }) {
  const [name, setName] = useState(initialName);
  const [link, setLink] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    const website = (e.currentTarget.elements.namedItem("website") as HTMLInputElement | null)?.value || "";
    const r = await fetch("/api/directory/suggest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, link, query, website }),
    }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok && j.ok) return setState("ok");
    setState("err");
    setMsg(
      j.error === "name" ? "Please enter a first and last name."
      : j.error === "link" ? "That link doesn't look right."
      : j.error === "rate_limited" ? "Thanks, that's plenty for now. Please try again later."
      : "Something went wrong. Please try again.",
    );
  }

  if (state === "ok") return <p className="sub-done">Thanks. Ella will take a look this week.</p>;

  return (
    <form className="dir-form" onSubmit={submit}>
      <label className="dir-label">
        <span>Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} required minLength={3} maxLength={80} autoComplete="off" />
      </label>
      <label className="dir-label">
        <span>A link about them <em>(optional)</em></span>
        <input value={link} onChange={(e) => setLink(e.target.value)} maxLength={300} inputMode="url" placeholder="https://" autoComplete="off" />
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" className="dir-hp" aria-hidden="true" />
      <button type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Suggest them"}</button>
      {state === "err" && <p className="sub-fine" role="alert">{msg}</p>}
    </form>
  );
}
