import { DeskChrome } from "@/components/DeskChrome";
import type { Session } from "@/lib/session";

export function AppShell({ session, children }: { session: Session; children: React.ReactNode }) {
  return (
    <DeskChrome userName={session.name} role={session.role}>
      {children}
    </DeskChrome>
  );
}
