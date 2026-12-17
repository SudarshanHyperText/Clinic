import { NextRequest, NextResponse } from "next/server";
import { googleAuthUrl, googleConfigured, makeOauthState, requestOrigin } from "@/lib/google";

export async function GET(req: NextRequest) {
  if (!googleConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", req.url));
  }
  const origin = requestOrigin(req);
  const state = await makeOauthState();
  return NextResponse.redirect(googleAuthUrl(origin, state));
}
