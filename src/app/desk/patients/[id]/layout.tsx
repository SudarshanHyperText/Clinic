import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { FileRail } from "@/components/FileRail";
import { prisma } from "@/lib/prisma";
import { canSeeClinical, patientPathAllowed } from "@/lib/roles";
import { readSession } from "@/lib/session";

export default async function PatientFileLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!patient) notFound();
  const path = (await headers()).get("x-pathname") || "";
  if (path && !patientPathAllowed(session.role, path)) {
    redirect(`/desk/patients/${id}`);
  }

  const [appointments, comms, vitals, notes, plans, procedures, files, rx, invoices] =
    await Promise.all([
      prisma.appointment.count({ where: { patientId: id } }),
      prisma.message.count({
        where: { clinicId: session.clinicId, toPhone: patient.phone },
      }),
      prisma.encounter.count({
        where: { patientId: id, NOT: { vitals: null } },
      }),
      prisma.encounter.count({ where: { patientId: id } }),
      prisma.treatmentPlan.count({ where: { encounter: { patientId: id } } }),
      prisma.procedure.count({ where: { encounter: { patientId: id } } }),
      prisma.patientDocument.count({ where: { patientId: id } }),
      prisma.prescription.count({ where: { encounter: { patientId: id } } }),
      prisma.invoice.count({ where: { patientId: id } }),
    ]);

  return (
    <div className="file-shell">
      <FileRail
        id={patient.id}
        name={patient.name}
        displayId={patient.displayId}
        gender={patient.gender}
        photoPath={patient.photoPath}
        counts={{
          appointments,
          comms,
          vitals,
          notes,
          plans,
          procedures,
          files,
          rx,
          invoices,
        }}
        clinical={canSeeClinical(session.role)}
      />
      <div className="file-body">{children}</div>
    </div>
  );
}
