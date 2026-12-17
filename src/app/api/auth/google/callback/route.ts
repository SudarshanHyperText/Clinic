import { NextRequest, NextResponse } from "next/server";
import {
  exchangeGoogleCode,
  googleConfigured,
  oauthStateOk,
  requestOrigin,
  signInGoogleUser,
} from "@/lib/google";
import { attachSessionCookie } from "@/lib/session";

export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const origin = requestOrigin(req);
  if (url.searchParams.get("error")) {
    return NextResponse.redirect(new URL("/login?error=google_denied", origin));
  }
  if (!googleConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", origin));
  }
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state") || "";
  if (!code || !(await oauthStateOk(state))) {
    return NextResponse.redirect(new URL("/login?error=google_failed", origin));
  }
  try {
    const profile = await exchangeGoogleCode(code, origin);
    const session = await signInGoogleUser(profile);
    const res = NextResponse.redirect(new URL("/desk/calendar", origin));
    await attachSessionCookie(res, session);
    return res;
  } catch (err) {
    console.error("Google sign-in failed", err);
    return NextResponse.redirect(new URL("/login?error=google_failed", origin));
  }
}