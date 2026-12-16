import { format } from "date-fns";
import { notFound } from "next/navigation";
import { RxComposer } from "@/components/RxComposer";
import { RxSlipRow } from "@/components/RxSlipRow";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

type RxItem = {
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
};

export default async function RxListPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const { edit } = await searchParams;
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
    e.prescriptions.map((rx) => ({ rx, doctor: e.doctor, at: e.createdAt })),
  );
  const editing = rxs.find((row) => row.rx.id === edit);
  const editingItems: RxItem[] = editing ? (JSON.parse(editing.rx.items) as RxItem[]) : [];
  const medicineList = medicines.map((m) => ({ name: m.name, unit: m.unit }));
  for (const item of editingItems) {
    if (item.drug && !medicineList.some((m) => m.name === item.drug)) {
      medicineList.push({ name: item.drug, unit: item.unit || "mg" });
    }
  }

  return (
    <>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}>
        {editing ? "Edit prescription" : "Prescriptions"}
      </h1>
      <RxComposer
        key={editing?.rx.id || "new"}
        patientId={patient.id}
        prescriptionId={editing?.rx.id}
        doctorId={editing?.doctor.id}
        advice={editing?.rx.advice || ""}
        initialRows={editingItems.map((item) => ({
          drug: item.drug || "",
          strength: item.strength || "",
          unit: item.unit || "mg",
          duration: item.duration || "5",
          durationUnit: item.durationUnit || "day",
          morning: item.morning || "0",
          noon: item.noon || "0",
          night: item.night || "0",
          food: item.food || "",
          instruction: item.instruction || "",
        }))}
        doctors={doctors.map((d) => ({ id: d.id, name: d.name }))}
        medicines={medicineList}
      />
      <section className="panel" style={{ marginTop: 14 }}>
        <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Earlier slips</h2>
        {rxs.map(({ rx, doctor, at }) => (
          <RxSlipRow
            key={rx.id}
            href={`/desk/patients/${patient.id}/rx/${rx.id}`}
            editHref={`/desk/patients/${patient.id}/rx?edit=${rx.id}`}
            label={`${format(at, "d MMM yyyy")} · ${doctor.name}`}
            patientId={patient.id}
            prescriptionId={rx.id}
          />
        ))}
        {rxs.length === 0 ? <p className="muted">No prescriptions yet.</p> : null}
      </section>
    </>
  );
}
