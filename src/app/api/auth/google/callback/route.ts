import { NextRequest, NextResponse } from "next/server";
import {
  exchangeGoogleCode,
  googleConfigured,
  oauthStateOk,
  signInGoogleUser,
} from "@/lib/google";
import { attachSessionCookie } from "@/lib/session";

const BASE = (process.env.APP_URL || "").replace(/\/$/, "");

export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  if (url.searchParams.get("error")) {
    return NextResponse.redirect(new URL("/login?error=google_denied", BASE));
  }
  if (!googleConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", BASE));
  }
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state") || "";
  if (!code || !(await oauthStateOk(state))) {
    return NextResponse.redirect(new URL("/login?error=google_failed", BASE));
  }
  try {
    const profile = await exchangeGoogleCode(code, BASE);
    const session = await signInGoogleUser(profile);
    const res = NextResponse.redirect(new URL("/desk/calendar", BASE));
    await attachSessionCookie(res, session);
    return res;
  } catch (err) {
    console.error("Google sign-in failed", err);
    return NextResponse.redirect(new URL("/login?error=google_failed", BASE));
  }
}