import { SignJWT, jwtVerify } from "jose";
import { prisma } from "./prisma";
import type { Session } from "./session";

function secret() {
  return new TextEncoder().encode(
    process.env.AUTH_SECRET || "vaidyadesk-dev-change-on-hostinger",
  );
}

export function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function requestOrigin(req: { headers: Headers; nextUrl: URL }) {
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || req.nextUrl.host)
    .split(",")[0]
    .trim();
  const proto = (req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", ""))
    .split(",")[0]
    .trim();
  return `${proto}://${host}`;
}

export function googleRedirectUri(origin: string) {
  return `${origin.replace(/\/$/, "")}/api/auth/google/callback`;
}

export async function makeOauthState() {
  return new SignJWT({ v: 1 })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(secret());
}

export async function oauthStateOk(state: string) {
  try {
    await jwtVerify(state, secret());
    return true;
  } catch {
    return false;
  }
}

export function googleAuthUrl(origin: string, state: string) {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    redirect_uri: googleRedirectUri(origin),
    response_type: "code",
    scope: "openid email",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

function decodeIdToken(idToken: string) {
  const part = idToken.split(".")[1];
  if (!part) throw new Error("id_token");
  return JSON.parse(Buffer.from(part, "base64url").toString()) as {
    sub?: string;
    email?: string;
    name?: string;
    given_name?: string;
  };
}

export async function exchangeGoogleCode(code: string, origin: string) {
  const body = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
    redirect_uri: googleRedirectUri(origin),
    grant_type: "authorization_code",
  });
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const token = (await tokenRes.json()) as {
    access_token?: string;
    id_token?: string;
    error?: string;
    error_description?: string;
  };
  if (!tokenRes.ok) {
    throw new Error(token.error_description || token.error || "token");
  }

  let sub = "";
  let email = "";
  let name = "";

  if (token.id_token) {
    const claims = decodeIdToken(token.id_token);
    sub = claims.sub || "";
    email = (claims.email || "").trim().toLowerCase();
    name = (claims.name || claims.given_name || "").trim();
  }

  if ((!sub || !email) && token.access_token) {
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    if (profileRes.ok) {
      const profile = (await profileRes.json()) as {
        sub?: string;
        email?: string;
        name?: string;
        given_name?: string;
      };
      sub = sub || profile.sub || "";
      email = email || (profile.email || "").trim().toLowerCase();
      name = name || (profile.name || profile.given_name || "").trim();
    }
  }

  if (!sub || !email) throw new Error("email");
  return {
    googleId: sub,
    email,
    name: name || email.split("@")[0],
  };
}

export async function signInGoogleUser(profile: {
  googleId: string;
  email: string;
  name: string;
}): Promise<Session> {
  let user = await prisma.user.findFirst({
    where: { OR: [{ googleId: profile.googleId }, { email: profile.email }] },
  });

  if (user && !user.active) {
    throw new Error("inactive");
  }

  if (!user) {
    const first = profile.name.split(" ")[0] || "Clinic";
    const clinic = await prisma.clinic.create({
      data: {
        name: `${first}'s clinic`,
        email: profile.email,
        plan: "solo",
        status: "pending",
        users: {
          create: {
            name: profile.name,
            email: profile.email,
            googleId: profile.googleId,
            authProvider: "google",
            role: "OWNER",
          },
        },
        doctors: {
          create: {
            name: profile.name.startsWith("Dr") ? profile.name : `Dr. ${profile.name}`,
            specialty: "General",
            color: "#163a72",
            email: profile.email,
          },
        },
      },
      include: { users: true },
    });
    user = clinic.users[0];
  } else if (!user.googleId) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { googleId: profile.googleId, authProvider: user.authProvider || "google" },
    });
  }

  return {
    userId: user.id,
    clinicId: user.clinicId,
    name: user.name,
    role: user.role,
    email: user.email,
  };
}
