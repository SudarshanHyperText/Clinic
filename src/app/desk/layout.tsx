import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { readSession } from "@/lib/session";

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const session = await readSession();
  if (!session) redirect("/login");
  return <AppShell session={session}>{children}</AppShell>;
}
