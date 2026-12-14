import { notFound } from "next/navigation";
import { addPlanAction } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function PlansPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
    include: { encounters: { include: { plans: true, doctor: true } } },
  });
  if (!patient) notFound();
  const doctors = await prisma.doctor.findMany({
    where: { clinicId: session.clinicId, active: true },
  });
  const plans = patient.encounters.flatMap((e) => e.plans.map((pl) => ({ pl, doctor: e.doctor.name })));
  return (
    <>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}>Treatment plans</h1>
      <form action={addPlanAction} className="panel">
        <input type="hidden" name="patientId" value={patient.id} />
        <label>Clinician</label>
        <select name="doctorId" required>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <label>Title</label>
        <input name="title" required />
        <label>Steps</label>
        <textarea name="steps" />
        <button className="btn btn-solid" style={{ marginTop: 12 }} type="submit">
          Add plan
        </button>
      </form>
      {plans.map(({ pl, doctor }) => (
        <article key={pl.id} className="panel" style={{ marginTop: 10 }}>
          <strong>{pl.title}</strong> · {pl.status}
          <p className="muted">{doctor}</p>
          <p>{pl.steps}</p>
        </article>
      ))}
    </>
  );
}
