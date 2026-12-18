import { DeskChrome } from "@/components/DeskChrome";
import type { Session } from "@/lib/session";

export function AppShell({
  session,
  showAdmin = false,
  children,
}: {
  session: Session;
  showAdmin?: boolean;
  children: React.ReactNode;
}) {
  return (
    <DeskChrome userName={session.name} role={session.role} showAdmin={showAdmin}>
      {children}
    </DeskChrome>
  );
}
