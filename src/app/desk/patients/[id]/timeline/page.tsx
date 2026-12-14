import { format } from "date-fns";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function TimelinePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
    include: {
      appointments: { include: { doctor: true } },
      encounters: { include: { doctor: true } },
      invoices: true,
      documents: true,
    },
  });
  if (!patient) notFound();
  const events = [
    ...patient.appointments.map((a) => ({
      at: a.startsAt,
      text: `Visit · ${a.doctor.name} · ${a.status}`,
    })),
    ...patient.encounters.map((e) => ({
      at: e.createdAt,
      text: `Note · ${e.doctor.name} · ${e.chiefComplaint || "chart"}`,
    })),
    ...patient.invoices.map((i) => ({
      at: i.createdAt,
      text: `Bill ${i.displayId} · ${i.status}`,
    })),
    ...patient.documents.map((d) => ({
      at: d.createdAt,
      text: `File · ${d.label}`,
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  return (
    <>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}>Timeline</h1>
      <section className="panel">
        {events.map((e, i) => (
          <p key={i}>
            <span className="muted">{format(e.at, "d MMM yyyy HH:mm")}</span>
            <br />
            {e.text}
          </p>
        ))}
        {events.length === 0 ? <p className="muted">Empty file.</p> : null}
      </section>
    </>
  );
}
