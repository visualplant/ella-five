"use client";
import { useEffect, useState } from "react";
import { foldName } from "@/lib/dir/text";
import TipForm, { useTipSender } from "@/components/TipForm";

type Cat = { slug: string; name: string };

// Empty state for a lookup with no confirmed person: two ways forward.
// After an email-confirm redirect, only the thank-you is shown; "Send another tip" restores both columns.
export default function PeopleNotFound({ query, categories, tipped }: { query: string; categories: Cat[]; tipped?: string }) {
  const sender = useTipSender();
  const [another, setAnother] = useState(false);
  // Set by "Send another tip": hides the PEOPLE overline and the searched-name h1, and empties the form.
  const [cleared, setCleared] = useState(false);
  const [email, setEmail] = useState("");
  const formKey = `${foldName(query)}::${tipped || ""}`;
  useEffect(() => {
    // A new search or a fresh confirm link should not inherit "Send another tip".
    setAnother(false);
    setCleared(false);
  }, [formKey]);
  const confirmed = Boolean(tipped) && !another;
  const initialDone = confirmed
    ? `Email confirmed — thank you. Ella will look into ${tipped}.`
    : null;
  const heading = query || tipped || "";
  return (
    <>
      {/* After "Send another tip" the PEOPLE overline and searched-name h1 are not rendered, so no empty gap is left. */}
      {!cleared && (
        <div className="dir-nf-head">
          <p className="eyebrow">People</p>
          <h1>{heading || "Find someone"}</h1>
        </div>
      )}
    <div className={`dir-empty${confirmed ? " dir-empty-confirmed" : ""}${cleared ? " dir-empty-cleared" : ""}`}>
      <div className="dir-opts">
        <section className="dir-opt" aria-labelledby={confirmed ? undefined : "opt-suggest"}>
          {!confirmed && (
            <>
              <p className="eyebrow">Suggest this person</p>
              <h2 id="opt-suggest" className="dir-opt-h">Send a tip to Ella</h2>
            </>
          )}
          <TipForm
            key={formKey}
            {...sender}
            categories={categories}
            initialName={query}
            clearOnReset
            idPrefix="nf-tip"
            source="people"
            query={query}
            initialDone={initialDone}
            preservedEmail={email}
            onEmailChange={setEmail}
            onResetDone={() => {
              setAnother(true);
              setCleared(true);
              // The header above the columns is gone, so bring the page back to the top.
              if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
              // Drop ?tipped= so a refresh shows the normal not-found page, not the thank-you.
              if (typeof window !== "undefined") {
                const u = new URL(window.location.href);
                u.searchParams.delete("tipped");
                // Keep the H1 and the form's name in sync with the person just tipped.
                if (query) u.searchParams.set("q", query);
                window.history.replaceState(null, "", u.pathname + u.search);
              }
            }}
          />
        </section>
        {!confirmed && (
          <section className="dir-opt" aria-labelledby="opt-self">
            <p className="eyebrow">Activate yourself</p>
            <h2 id="opt-self" className="dir-opt-h">Activate yourself in the Directory</h2>
            <p className="dir-p">Sign in with GitHub or LinkedIn to show it&apos;s you, then describe your work in your own words. Ella reviews every submission. A directory activation is not a place on the 5x5.</p>
            <p className="eyebrow dir-signin-label">Sign in with</p>
            <div className="dir-signin dir-signin-compact">
              <a className="dir-btn" href="/api/directory/claim/start?provider=github">GitHub</a>
              <a className="dir-btn" href="/api/directory/claim/start?provider=linkedin_oidc">LinkedIn</a>
            </div>
            <p className="sub-fine">We only use your sign-in to confirm it&apos;s you. <a href="/privacy">We don&apos;t post anything or keep your email.</a></p>
          </section>
        )}
      </div>
    </div>
    </>
  );
}
