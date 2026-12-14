import { format } from "date-fns";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";
import { statusLabel } from "@/lib/status";

export default async function PatientAppointmentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
    include: {
      appointments: { orderBy: { startsAt: "desc" }, include: { doctor: true } },
    },
  });
  if (!patient) notFound();
  return (
    <>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}>Appointments</h1>
      <section className="panel">
        {patient.appointments.map((a) => (
          <p key={a.id}>
            {format(a.startsAt, "d MMM yyyy, h:mm a")} · {a.doctor.name} · {statusLabel(a.status)}
          </p>
        ))}
        {patient.appointments.length === 0 ? <p className="muted">No visits yet.</p> : null}
      </section>
    </>
  );
}
