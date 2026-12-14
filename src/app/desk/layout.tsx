import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const session = await readSession();
  if (!session) redirect("/login");
  const clinic = await prisma.clinic.findUnique({ where: { id: session.clinicId } });
  return (
    <AppShell session={session} clinicName={clinic?.name || "Practice"}>
      {children}
    </AppShell>
  );
}
