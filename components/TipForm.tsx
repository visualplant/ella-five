"use client";
import { useEffect, useRef, useState } from "react";
import type { SubscriberSession } from "@/lib/rising";

type Cat = { slug: string; name: string };
type TipState = "idle" | "sending" | "ok" | "pending" | "denied" | "err";

/** Who is sending: the subscriber session Rising Stars already keeps (cookie, claim link or localStorage). */
export function useTipSender() {
  const [subscriber, setSubscriber] = useState<SubscriberSession | null>(null);
  const [claimToken, setClaimToken] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const sync = (s: SubscriberSession | null) => {
    setSubscriber(s);
    try {
      if (s) localStorage.setItem("ella_subscriber", JSON.stringify(s));
      else localStorage.removeItem("ella_subscriber");
    } catch {
      // ignore storage errors
    }
  };
  useEffect(() => {
    let mounted = true;
    let claimParam: string | null = null;
    try {
      claimParam = new URLSearchParams(window.location.search).get("claim");
      if (claimParam) {
        setClaimToken(claimParam);
        localStorage.setItem("ella_claim_token", claimParam);
      } else {
        const saved = localStorage.getItem("ella_claim_token");
        if (saved) setClaimToken(saved);
      }
    } catch {
      // ignore
    }
    const qs = claimParam ? `?claim=${encodeURIComponent(claimParam)}` : "";
    fetch(`/api/rising-stars${qs}`)
      .then((r) => r.json())
      .then((j) => {
        if (!mounted) return;
        if (j?.subscriber) sync(j.subscriber);
        else {
          try {
            const parsed = JSON.parse(localStorage.getItem("ella_subscriber") || "null") as SubscriberSession | null;
            if (parsed?.email || parsed?.memberSlug) setSubscriber(parsed);
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
    const onSubEvent = (e: Event) => {
      const detail = (e as CustomEvent<SubscriberSession>).detail;
      if (detail?.email || detail?.memberSlug) {
        setSubscriber(detail);
        setResetKey((n) => n + 1);
      }
    };
    window.addEventListener("ella:subscriber", onSubEvent);
    return () => {
      mounted = false;
      window.removeEventListener("ella:subscriber", onSubEvent);
    };
  }, []);
  return { subscriber, claimToken, onSubscriber: sync, resetKey };
}

/** The "Send a person tip to Ella" form. Used on Rising Stars and on the People not-found page. */
export default function TipForm({
  categories,
  subscriber,
  claimToken,
  onSubscriber,
  resetKey = 0,
  initialName = "",
  initialDone = null,
  idPrefix = "tip",
  source = "rising",
  query = "",
  onResetDone,
  preservedEmail,
  onEmailChange,
  clearOnReset = false,
}: {
  categories: Cat[];
  subscriber: SubscriberSession | null;
  claimToken: string | null;
  onSubscriber: (s: SubscriberSession | null) => void;
  resetKey?: number;
  initialName?: string;
  initialDone?: string | null;
  idPrefix?: string;
  /** Server-enforced origin of the tip. Rising Stars omits this (defaults to "rising"). */
  source?: "rising" | "people";
  query?: string;
  /** Called when the person dismisses a completed tip to send another. Rising Stars does not pass this. */
  onResetDone?: () => void;
  /** Optional email to restore across remounts (People not-found). Rising Stars omits this. */
  preservedEmail?: string;
  onEmailChange?: (email: string) => void;
  /** "Send another tip" also empties name, link, discipline and why (People not-found). */
  clearOnReset?: boolean;
}) {
  const [tipName, setTipName] = useState(initialName);
  const [tipUrl, setTipUrl] = useState("");
  const [tipCat, setTipCat] = useState<string>("");
  const [tipNote, setTipNote] = useState("");
  const [tipEmail, setTipEmailState] = useState(preservedEmail ?? "");
  const setTipEmail = (v: string) => {
    setTipEmailState(v);
    onEmailChange?.(v);
  };
  const [tipUseCustomEmail, setTipUseCustomEmail] = useState(false);
  const [state, setState] = useState<TipState>(initialDone ? "ok" : "idle");
  const [msg, setMsg] = useState(initialDone || "");

  // A confirmed-email link shows the thank-you; a changed sender starts the form over.
  useEffect(() => {
    if (initialDone) {
      setState("ok");
      setMsg(initialDone);
    }
  }, [initialDone]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setState("idle");
  }, [resetKey]);

  async function handleTipSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    setMsg("");
    const emailToSend = tipUseCustomEmail || !subscriber ? tipEmail.trim() : subscriber.email;
    const r = await fetch("/api/rising-stars/tip", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: tipName,
        url: tipUrl,
        category: tipCat || undefined,
        note: tipNote,
        ...(emailToSend ? { email: emailToSend } : {}),
        ...(claimToken && !tipUseCustomEmail ? { claim: claimToken } : {}),
        ...(source === "people" ? { source: "people", query } : {}),
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (j?.subscriber) onSubscriber(j.subscriber);
    if (r.status === 202 || j?.code === "NEEDS_VERIFICATION") {
      setState("pending");
      setMsg(j?.message || "Check your inbox for a one-click link to confirm your email and send your tip to Ella.");
      return;
    }
    if (r.status === 403 || j?.code === "NOT_ON_LIST") {
      setState("denied");
      setMsg(j?.message || "Only those who made the list can send a person tip to Ella.");
      return;
    }
    if (!r.ok) {
      setState("err");
      setMsg(j?.message || "Please enter a name and a valid email address.");
      return;
    }
    setState("ok");
    setMsg(j?.message || "Thank you. Ella will look into them.");
    setTipName("");
    setTipUrl("");
    setTipCat("");
    setTipNote("");
    setTipUseCustomEmail(false);
  }

  return (
    <>
    {state === "ok" ? (
      <div className="rs-tip-done" role="status">
        <p className="sub-done">{msg}</p>
        <p>
          <button
            type="button"
            className="rs-link-btn"
            onClick={() => {
              setState("idle");
              setMsg("");
              if (clearOnReset) {
                setTipName("");
                setTipUrl("");
                setTipCat("");
                setTipNote("");
              }
              onResetDone?.();
            }}
          >
            Send another tip
          </button>
        </p>
      </div>
    ) : (
      <form className="rs-tip-form" onSubmit={handleTipSubmit}>
        <div className="rs-tip-grid">
          <div className="rs-field">
            <label htmlFor={`${idPrefix}-name`}>Person’s name</label>
            <input
              id={`${idPrefix}-name`}
              name="name"
              type="text"
              required
              placeholder="e.g. Jane Doe"
              value={tipName}
              onChange={(e) => setTipName(e.target.value)}
            />
          </div>
          <div className="rs-field">
            <label htmlFor={`${idPrefix}-url`}>Public link (portfolio, launch post, GitHub, X, LinkedIn)</label>
            <input
              id={`${idPrefix}-url`}
              name="url"
              type="text"
              placeholder="https://…"
              value={tipUrl}
              onChange={(e) => setTipUrl(e.target.value)}
            />
          </div>
        </div>

        <fieldset className="rs-tip-cats">
          <legend>Discipline (optional)</legend>
          <div className="chips">
            {categories.map((c) => (
              <label key={c.slug} className="chip">
                <input
                  type="radio"
                  name="category"
                  checked={tipCat === c.slug}
                  onClick={() => setTipCat((cur) => (cur === c.slug ? "" : c.slug))}
                  onChange={() => {}}
                />
                <span>{c.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="rs-field">
          <label htmlFor={`${idPrefix}-note`}>Why do you love them? What did they build or shape?</label>
          <textarea
            id={`${idPrefix}-note`}
            name="note"
            rows={3}
            placeholder="Shipped product, research paper, open-source project, or launch receipt…"
            value={tipNote}
            onChange={(e) => setTipNote(e.target.value)}
          />
        </div>

        {(!subscriber || tipUseCustomEmail) ? (
          <div className="rs-tip-submit-row">
            <div className="rs-field rs-email-field">
              <label htmlFor={`${idPrefix}-email`}>Your email address</label>
              <input
                id={`${idPrefix}-email`}
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={tipEmail}
                onChange={(e) => setTipEmail(e.target.value)}
              />
            </div>
            <button type="submit" disabled={state === "sending"}>
              {state === "sending" ? "Sending…" : "Send tip to Ella"}
            </button>
          </div>
        ) : (
          <div className="rs-tip-submit-bar">
            <button type="submit" disabled={state === "sending"}>
              {state === "sending" ? "Sending…" : "Send tip to Ella"}
            </button>
            <span className="rs-tip-who">
              {subscriber.isListMember && subscriber.memberName
                ? `Sending as ${subscriber.memberName}${subscriber.verified ? "" : " (will confirm by email)"}`
                : `Using ${subscriber.email}`}{" "}
              ·{" "}
              <button
                type="button"
                className="rs-link-btn"
                onClick={() => {
                  setTipEmail(subscriber.email);
                  setTipUseCustomEmail(true);
                }}
              >
                Use a different email
              </button>
            </span>
          </div>
        )}

        {(state === "pending" || state === "denied" || state === "err") && (
          <p className="rs-notice" role="status" aria-live="polite">
            <span>{msg}</span>{" "}
            {!tipUseCustomEmail && subscriber && (
              <button
                type="button"
                className="rs-link-btn"
                onClick={() => {
                  setTipEmail(subscriber.email);
                  setTipUseCustomEmail(true);
                  setState("idle");
                }}
              >
                Use a different email
              </button>
            )}
          </p>
        )}
      </form>
    )}
    </>
  );
}
