import { prisma } from "./prisma";

export function isAdminEmail(email: string) {
  const list = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

export type ClinicAccess = {
  status?: string;
  accessUntil?: Date | null;
  name?: string;
};

export function clinicIsOpen(clinic: ClinicAccess | null | undefined, email: string) {
  if (isAdminEmail(email)) return true;
  if (!clinic || clinic.status !== "active") return false;
  if (!clinic.accessUntil) return true;
  return new Date(clinic.accessUntil).getTime() > Date.now();
}

export function deskPath(clinic: ClinicAccess | null | undefined, email: string) {
  return clinicIsOpen(clinic, email) ? "/desk/calendar" : "/desk/locked";
}

export function daysRemaining(accessUntil: Date | null | undefined) {
  if (!accessUntil) return null;
  const ms = new Date(accessUntil).getTime() - Date.now();
  if (ms <= 0) return 0;
  return Math.ceil(ms / 86_400_000);
}

export function accessLeftText(status: string, accessUntil: Date | null | undefined) {
  if (status !== "active") return "No access";
  const days = daysRemaining(accessUntil);
  if (days === null) return "No end date";
  if (days === 0) return "0 days left";
  return days === 1 ? "1 day left" : `${days} days left`;
}

export async function clinicGate(clinicId: string) {
  return prisma.clinic.findUnique({
    where: { id: clinicId },
    select: { status: true, name: true, accessUntil: true },
  });
}
