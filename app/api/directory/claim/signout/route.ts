import { signOutResponse } from "@/lib/dir/oauth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export function POST(req: Request) {
  return signOutResponse(req);
}
