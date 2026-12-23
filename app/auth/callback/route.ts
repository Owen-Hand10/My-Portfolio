import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

// Relative redirects keep the visitor on the address they arrived at. Behind a proxy
// such as Codespaces, request.url reports localhost instead of the public address.
function redirectTo(path: string) {
  return new NextResponse(null, { status: 307, headers: { Location: path } });
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const requestedPath = request.nextUrl.searchParams.get("next");
  const nextPath = requestedPath === "/onboarding" || requestedPath?.startsWith("/dashboard")
    ? requestedPath
    : "/dashboard";

  if (code) {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("Email confirmation failed:", error.message);
      return redirectTo("/sign-in?error=confirmation");
    }
  }

  return redirectTo(nextPath);
}
