export const metadata = { title: "Confirm", robots: { index: false } };
type Copy = { h: string; p: string; cta?: [string, string] };
const copy: Record<string, Copy> = {
  ok: { h: "You are subscribed.", p: "We will write only when a list you follow changes." },
  invalid: { h: "That link has expired.", p: "It may already have been used, or it is more than a few days old. You can subscribe again in a moment.", cta: ["/subscribe", "Subscribe again"] },
  error: { h: "Something went wrong.", p: "We could not finish confirming just now. Please try the link again in a minute, or subscribe again.", cta: ["/subscribe", "Subscribe again"] },
  unavailable: { h: "Not quite ready.", p: "Subscriptions open soon. Thank you for your patience." },
};

// Tip variant: confirm links from a People-page tip (marked tip=1 in the email) land here on failure.
type TipCopy = { h: string; p: string; cta: string };
const tipCopy: Record<string, TipCopy> = {
  "tip-error": { h: "Something went wrong.", p: "We couldn’t save your tip just now. Please try the link again in a minute, or send the tip again.", cta: "Send the tip again" },
  "tip-invalid": { h: "That link has expired.", p: "It may already have been used, or it is more than a couple of days old. You can send the tip again.", cta: "Send the tip again" },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ s?: string | string[]; n?: string | string[] }> }) {
  let key = "invalid";
  let tipName = "";
  try {
    const sp = await searchParams;
    key = (Array.isArray(sp.s) ? sp.s[0] : sp.s) || "invalid";
    const n = Array.isArray(sp.n) ? sp.n[0] : sp.n;
    tipName = (n || "").trim().slice(0, 80);
  } catch { /* fall through */ }
  const tip = Object.prototype.hasOwnProperty.call(tipCopy, key) ? tipCopy[key] : null;
  if (tip) {
    const again = tipName ? `/people?${new URLSearchParams({ q: tipName }).toString()}` : "/people";
    return (
      <section className="hero wrap compact">
        <p className="eyebrow">Confirm tip</p>
        <h1>{tip.h}</h1>
        <p className="lede">{tip.p}</p>
        <p><a href={again}>{tip.cta}</a>{" · "}<a href="/">Back to Ella</a></p>
      </section>
    );
  }
  const c = Object.prototype.hasOwnProperty.call(copy, key) ? copy[key] : copy.invalid;
  return (
    <section className="hero wrap compact">
      <p className="eyebrow">Confirm</p>
      <h1>{c.h}</h1>
      <p className="lede">{c.p}</p>
      <p>{c.cta ? <><a href={c.cta[0]}>{c.cta[1]}</a>{" · "}</> : null}<a href="/">Back to Ella</a></p>
    </section>
  );
}
