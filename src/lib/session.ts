import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextResponse } from "next/server";
import { clinicIsOpen } from "./access";
import { prisma } from "./prisma";
import { isOwner } from "./roles";

const COOKIE = "vd_session";

export type Session = {
  userId: string;
  clinicId: string;
  name: string;
  role: string;
  email: string;
};

function secret() {
  return new TextEncoder().encode(
    process.env.AUTH_SECRET || "vaidyadesk-dev-change-on-hostinger",
  );
}

export async function signSession(payload: Session) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(secret());
}

export async function readSession(): Promise<Session | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const claimed = payload as unknown as Session;
    const user = await prisma.user.findUnique({
      where: { id: claimed.userId },
      select: {
        id: true,
        clinicId: true,
        name: true,
        role: true,
        email: true,
        active: true,
      },
    });
    if (!user || !user.active) return null;
    return {
      userId: user.id,
      clinicId: user.clinicId,
      name: user.name,
      role: user.role,
      email: user.email,
    };
  } catch {
    return null;
  }
}

const SESSION_COOKIE = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 14,
};

export async function setSessionCookie(payload: Session) {
  const token = await signSession(payload);
  const jar = await cookies();
  jar.set(COOKIE, token, SESSION_COOKIE);
}

export async function attachSessionCookie(res: NextResponse, payload: Session) {
  const token = await signSession(payload);
  res.cookies.set(COOKIE, token, SESSION_COOKIE);
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function requireSession() {
  const session = await readSession();
  if (!session) {
    throw new Error("UNAUTHENTICATED");
  }
  const clinic = await prisma.clinic.findUnique({
    where: { id: session.clinicId },
    select: { status: true, accessUntil: true },
  });
  if (!clinicIsOpen(clinic, session.email)) {
    redirect("/desk/locked");
  }
  return session;
}

export async function requireOwner() {
  const session = await requireSession();
  if (!isOwner(session.role)) {
    redirect("/desk/calendar");
  }
  return session;
}
