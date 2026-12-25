import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ClinicLocked } from "@/components/ClinicLocked";
import { clinicGate, clinicIsOpen, isAdminEmail } from "@/lib/access";
import { deskPathAllowed } from "@/lib/roles";
import { readSession } from "@/lib/session";

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const session = await readSession();
  if (!session) redirect("/login");
  const clinic = await clinicGate(session.clinicId);
  if (!clinic) redirect("/login");
  const admin = isAdminEmail(session.email);
  const open = clinicIsOpen(clinic, session.email);
  const path = (await headers()).get("x-pathname") || "";
  if (!open && path && path !== "/desk/locked") redirect("/desk/locked");
  if (open && path === "/desk/locked") redirect("/desk/calendar");
  if (open && path && !deskPathAllowed(session.role, path)) redirect("/desk/calendar");
  if (!open) return <ClinicLocked clinicName={clinic.name} />;
  return (
    <AppShell session={session} showAdmin={admin}>
      {children}
    </AppShell>
  );
}
