import { format } from "date-fns";
import { notFound } from "next/navigation";
import { paiseToInr } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function PatientInvoicesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
    include: { invoices: { orderBy: { createdAt: "desc" } } },
  });
  if (!patient) notFound();
  return (
    <>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}>Invoices</h1>
      <section className="panel">
        {patient.invoices.map((inv) => (
          <p key={inv.id}>
            {inv.displayId} · {format(inv.createdAt, "d MMM yyyy")} · {paiseToInr(inv.totalPaise)} ·{" "}
            {inv.status}
          </p>
        ))}
        {patient.invoices.length === 0 ? <p className="muted">No bills on this file.</p> : null}
      </section>
    </>
  );
}
