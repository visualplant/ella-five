// Server-only Supabase RPC calls for the directory queue and claims.
// Uses PostgREST directly (no client SDK). Every write function checks the
// directory write token inside Postgres; the token never leaves the server.


export function dbConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY && writeToken());
}

export function writeToken(): string | undefined {
  return process.env.DIRECTORY_WRITE_TOKEN || undefined;
}

export async function rpc<T = unknown>(fn: string, args: Record<string, unknown>, withToken = true): Promise<T> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("database not configured");
  const body = withToken ? { write_token: writeToken(), ...args } : args;
  const r = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!r.ok) {
    // Never echo the request body; it carries the write token.
    const msg = await r.text().catch(() => "");
    throw new Error(`rpc ${fn} failed (${r.status}): ${msg.slice(0, 200)}`);
  }
  return (await r.json()) as T;
}
