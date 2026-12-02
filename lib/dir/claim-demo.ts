// Preview-only walkthrough of claim states. The page passes a state in only
// when VERCEL_ENV is not production. The client never writes to the API or
// to Supabase while a demo state is set.

export const DEMO_KEYS = ["signed-out", "form", "pending", "site-link", "live", "rejected"] as const;
export type DemoKey = (typeof DEMO_KEYS)[number];

export type DemoClaim = {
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
export type DemoState = {
  key: DemoKey;
  providers: { id: string; label: string }[];
  identity: { provider: string; login: string | null; name: string | null } | null;
  claim: DemoClaim | null;
};

const PROVIDERS = [
  { id: "github", label: "GitHub" },
  { id: "linkedin_oidc", label: "LinkedIn" },
];
const IDENTITY = { provider: "GitHub", login: "octocat", name: "Quinna Testwright" };
const CLAIM: DemoClaim = {
  id: "demo",
  name: "Quinna Testwright",
  role: "Research Engineer",
  org: "Example Lab",
  bio: "Test listing for the directory v2 preview. Delete after review.",
  links: ["https://github.com/octocat", "https://example.com"],
  token: "ella-verify-preview-token",
  signedInWith: "GitHub",
  login: "octocat",
  siteVerified: null,
  status: "verified",
};

export const DEMO_LINKS: { key: DemoKey; label: string }[] = [
  { key: "signed-out", label: "Sign in" },
  { key: "form", label: "Form" },
  { key: "pending", label: "Pending review" },
  { key: "site-link", label: "Link your site" },
  { key: "live", label: "Live" },
  { key: "rejected", label: "Not approved" },
];

export function demoAllowed(env = process.env.VERCEL_ENV): boolean {
  return env !== "production";
}

export function parseDemo(raw: string | undefined | null): DemoKey | null {
  if (!demoAllowed()) return null;
  return DEMO_KEYS.includes(raw as DemoKey) ? (raw as DemoKey) : null;
}

export function demoState(key: DemoKey): DemoState {
  switch (key) {
    case "signed-out":
      return { key, providers: PROVIDERS, identity: null, claim: null };
    case "form":
      return { key, providers: PROVIDERS, identity: IDENTITY, claim: null };
    case "pending":
      return { key, providers: PROVIDERS, identity: IDENTITY, claim: { ...CLAIM, siteVerified: "https://example.com", status: "verified" } };
    case "site-link":
      return { key, providers: PROVIDERS, identity: IDENTITY, claim: { ...CLAIM, siteVerified: null, status: "verified" } };
    case "live":
      return { key, providers: PROVIDERS, identity: IDENTITY, claim: { ...CLAIM, siteVerified: "https://example.com", status: "approved" } };
    case "rejected":
      return { key, providers: PROVIDERS, identity: IDENTITY, claim: { ...CLAIM, siteVerified: null, status: "rejected" } };
  }
}
