import { format } from "date-fns";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/PrintButton";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

type Item = {
  drug: string;
  strength?: string;
  unit?: string;
  duration?: string;
  durationUnit?: string;
  morning?: string;
  noon?: string;
  night?: string;
  food?: string;
  instruction?: string;
  dose?: string;
  days?: string;
};

export default async function RxPrintPage({
  params,
}: {
  params: Promise<{ id: string; rxId: string }>;
}) {
  const session = await readSession();
  if (!session) return null;
  const { id, rxId } = await params;
  const rx = await prisma.prescription.findFirst({
    where: { id: rxId, encounter: { patientId: id } },
    include: {
      encounter: {
        include: { patient: { include: { clinic: true } }, doctor: true },
      },
    },
  });
  if (!rx) notFound();
  const items = JSON.parse(rx.items) as Item[];
  const { patient, doctor } = rx.encounter;

  return (
    <div className="rx-print panel">
      <p className="no-print">
        <Link href={`/desk/patients/${patient.id}/rx`}>Back</Link>
        {" · "}
        <PrintButton />
      </p>
      <header>
        <div>
          <h1 style={{ margin: 0 }}>{patient.clinic.name}</h1>
          <p className="muted">
            {patient.clinic.address} · {patient.clinic.phone}
          </p>
        </div>
        <div>
          <strong>{doctor.name}</strong>
          <div className="muted">{doctor.specialty}</div>
        </div>
      </header>
      <p>
        <strong>{patient.name}</strong> · {patient.displayId} · {patient.phone}
        <br />
        {format(rx.createdAt, "d MMMM yyyy")}
      </p>
      <table className="table">
        <thead>
          <tr>
            <th>Medicine</th>
            <th>M</th>
            <th>N</th>
            <th>Nt</th>
            <th>Days</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            <tr key={i}>
              <td>
                {item.drug} {item.strength} {item.unit}
                {item.food ? <div className="muted">{item.food}</div> : null}
                {item.instruction ? <div className="muted">{item.instruction}</div> : null}
                {item.dose ? <div className="muted">{item.dose}</div> : null}
              </td>
              <td>{item.morning ?? "—"}</td>
              <td>{item.noon ?? "—"}</td>
              <td>{item.night ?? "—"}</td>
              <td>
                {item.duration || item.days || ""} {item.durationUnit || ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rx.advice ? (
        <p>
          <strong>Advice:</strong> {rx.advice}
        </p>
      ) : null}
      <p className="hint">Not a marketplace Rx pad. VaidyaCare slip for this practice only.</p>
    </div>
  );
}
