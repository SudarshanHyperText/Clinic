import { DeskChrome } from "@/components/DeskChrome";
import type { Session } from "@/lib/session";

export function AppShell({
  session,
  clinicName,
  children,
}: {
  session: Session;
  clinicName: string;
  children: React.ReactNode;
}) {
  return (
    <DeskChrome clinicName={clinicName} userName={session.name} role={session.role}>
      {children}
    </DeskChrome>
  );
}
