import { format } from "date-fns";
import { notFound } from "next/navigation";
import { saveVitalsAction } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function VitalsPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
    include: { encounters: { orderBy: { createdAt: "desc" }, include: { doctor: true } } },
  });
  if (!patient) notFound();
  const doctors = await prisma.doctor.findMany({
    where: { clinicId: session.clinicId, active: true },
  });
  const rows = patient.encounters.filter((e) => e.vitals);
  return (
    <>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}>Vital signs</h1>
      <form action={saveVitalsAction} className="panel form-grid two">
        <input type="hidden" name="patientId" value={patient.id} />
        <div style={{ gridColumn: "1 / -1" }}>
          <label>Clinician</label>
          <select name="doctorId" required>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>BP</label>
          <input name="bp" placeholder="120/80" />
        </div>
        <div>
          <label>Pulse</label>
          <input name="pulse" />
        </div>
        <div>
          <label>Temp</label>
          <input name="temp" />
        </div>
        <div>
          <label>SpO2</label>
          <input name="spo2" />
        </div>
        <div>
          <label>Weight</label>
          <input name="weight" />
        </div>
        <button className="btn btn-solid" type="submit">
          Save vitals
        </button>
      </form>
      <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
        {rows.map((e) => (
          <article key={e.id} className="panel">
            <p className="muted">
              {format(e.createdAt, "d MMM yyyy HH:mm")} · {e.doctor.name}
            </p>
            <p>{e.vitals}</p>
          </article>
        ))}
      </div>
    </>
  );
}
