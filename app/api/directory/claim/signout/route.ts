import { SESSION_COOKIE } from "@/lib/dir/oauth";

export const dynamic = "force-dynamic";

export function POST() {
  const res = Response.json({ ok: true });
  res.headers.append("set-cookie", `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
  return res;
}
