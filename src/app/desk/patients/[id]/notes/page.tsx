import { format } from "date-fns";
import { notFound } from "next/navigation";
import { NotesForm } from "@/components/NotesForm";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function NotesPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
    include: {
      encounters: { orderBy: { createdAt: "desc" }, include: { doctor: true } },
    },
  });
  if (!patient) notFound();
  const doctors = await prisma.doctor.findMany({
    where: { clinicId: session.clinicId, active: true },
  });

  return (
    <>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}>Clinical notes</h1>
      <NotesForm
        patientId={patient.id}
        doctors={doctors.map((d) => ({ id: d.id, name: d.name }))}
      />
      <div style={{ marginTop: 16, display: "grid", gap: 12 }}>
        {patient.encounters.map((e) => (
          <article key={e.id} className="panel">
            <p className="muted">
              {format(e.createdAt, "d MMM yyyy")} · {e.doctor.name}
            </p>
            <p>
              <strong>Complaints:</strong> {e.chiefComplaint || "—"}
            </p>
            {e.observations ? (
              <p>
                <strong>Observations:</strong> {e.observations}
              </p>
            ) : null}
            {e.investigations ? (
              <p>
                <strong>Investigations:</strong> {e.investigations}
              </p>
            ) : null}
            {e.diagnoses ? (
              <p>
                <strong>Diagnoses:</strong> {e.diagnoses}
              </p>
            ) : null}
            {e.notes ? <p>{e.notes}</p> : null}
            {e.followUpOn ? <p className="hint">Follow-up {e.followUpOn}</p> : null}
          </article>
        ))}
      </div>
    </>
  );
}
