import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Signs the user out. POST only, so a link or image on another site can't log people out,
 * and only from LeadMinder's own pages, so a form on another site can't either.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) return new NextResponse("Not allowed", { status: 403 });
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/login?signed_out=1", request.url), { status: 303 });
}
