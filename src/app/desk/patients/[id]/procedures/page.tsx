import { notFound } from "next/navigation";
import { addProcedureAction } from "@/lib/actions";
import { paiseToInr } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function ProceduresPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
    include: { encounters: { include: { procedures: true, doctor: true } } },
  });
  if (!patient) notFound();
  const doctors = await prisma.doctor.findMany({
    where: { clinicId: session.clinicId, active: true },
  });
  const items = patient.encounters.flatMap((e) =>
    e.procedures.map((pr) => ({ pr, doctor: e.doctor.name })),
  );
  return (
    <>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}>Completed procedures</h1>
      <form action={addProcedureAction} className="panel">
        <input type="hidden" name="patientId" value={patient.id} />
        <label>Clinician</label>
        <select name="doctorId" required>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <label>Procedure</label>
        <input name="name" required />
        <label>Fee ₹</label>
        <input name="fee" type="number" />
        <button className="btn btn-solid" style={{ marginTop: 12 }} type="submit">
          Mark completed
        </button>
      </form>
      {items.map(({ pr, doctor }) => (
        <p key={pr.id} className="panel" style={{ marginTop: 10 }}>
          {pr.name} · {paiseToInr(pr.feePaise)} · {pr.status} · {doctor}
        </p>
      ))}
    </>
  );
}
