import { redirect } from "next/navigation";
import { ClinicAccessForm } from "@/components/ClinicAccessForm";
import { accessLeftText, isAdminEmail } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function AdminClinicsPage() {
  const session = await readSession();
  if (!session || !isAdminEmail(session.email)) redirect("/desk/calendar");
  const clinics = await prisma.clinic.findMany({
    orderBy: { createdAt: "desc" },
    include: { users: { select: { email: true }, take: 1 } },
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Clinics</h1>
          <p className="sub">Choose 1 month, 1 year, or a number of days. Save asks for the PIN.</p>
        </div>
      </div>
      <section className="panel">
        <ClinicAccessForm
          clinics={clinics.map((clinic) => ({
            id: clinic.id,
            name: clinic.name,
            email: clinic.users[0]?.email || clinic.email || "—",
            accessText: accessLeftText(clinic.status, clinic.accessUntil),
          }))}
        />
      </section>
    </>
  );
}
