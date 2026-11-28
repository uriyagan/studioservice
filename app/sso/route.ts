import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { HUB_OWNER_EMAIL, verifyHubToken } from "@/lib/hub-sso";

// Opened by Ulisses Hub with a short-lived signed token. Creates the owner's normal
// Supabase session (cookies) server-side and goes to /admin. The regular /login is unchanged.
export async function GET(request: NextRequest) {
  const fail = () =>
    new NextResponse("הקישור לא תקף או שפג תוקפו.", {
      status: 401,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });

  if (!(await verifyHubToken(request.nextUrl.searchParams.get("token")))) return fail();

  const { data } = await createAdminClient().auth.admin.generateLink({
    type: "magiclink",
    email: HUB_OWNER_EMAIL,
  });
  const tokenHash = (data?.properties as { hashed_token?: string } | undefined)?.hashed_token;
  if (!tokenHash) return fail();

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
  if (error) return fail();

  const res = NextResponse.redirect(new URL("/admin", request.url), 303);
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
