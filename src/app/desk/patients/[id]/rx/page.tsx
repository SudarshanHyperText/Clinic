import { format } from "date-fns";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RxComposer } from "@/components/RxComposer";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function RxListPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
    include: {
      encounters: {
        orderBy: { createdAt: "desc" },
        include: { prescriptions: true, doctor: true },
      },
    },
  });
  if (!patient) notFound();
  const doctors = await prisma.doctor.findMany({
    where: { clinicId: session.clinicId, active: true },
  });
  const medicines = await prisma.inventoryItem.findMany({
    where: { clinicId: session.clinicId, kind: "drug" },
    orderBy: { name: "asc" },
  });
  const rxs = patient.encounters.flatMap((e) =>
    e.prescriptions.map((rx) => ({ rx, doctor: e.doctor.name, at: e.createdAt })),
  );

  return (
    <>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}>Prescriptions</h1>
      <RxComposer
        patientId={patient.id}
        doctors={doctors.map((d) => ({ id: d.id, name: d.name }))}
        medicines={medicines.map((m) => ({ name: m.name, unit: m.unit }))}
      />
      <section className="panel" style={{ marginTop: 14 }}>
        <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Earlier slips</h2>
        {rxs.map(({ rx, doctor, at }) => (
          <p key={rx.id}>
            <Link href={`/desk/patients/${patient.id}/rx/${rx.id}`}>
              {format(at, "d MMM yyyy")} · {doctor}
            </Link>
          </p>
        ))}
        {rxs.length === 0 ? <p className="muted">No prescriptions yet.</p> : null}
      </section>
    </>
  );
}
