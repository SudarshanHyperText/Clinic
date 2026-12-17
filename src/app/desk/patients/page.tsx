import Link from "next/link";
import { PatientBrowser } from "@/components/PatientBrowser";
import { PhoneField } from "@/components/PhoneField";
import { addGroupAction, createPatientAction } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string }>;
}) {
  const session = await readSession();
  if (!session) return null;
  const { group } = await searchParams;
  const groups = await prisma.patientGroup.findMany({
    where: { clinicId: session.clinicId },
    include: { _count: { select: { patients: true } } },
    orderBy: { name: "asc" },
  });
  const patients = await prisma.patient.findMany({
    where: {
      clinicId: session.clinicId,
      ...(group ? { groupId: group } : {}),
    },
    orderBy: { createdAt: "asc" },
  });
  const total = await prisma.patient.count({ where: { clinicId: session.clinicId } });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Patients</h1>
          <p className="sub">{total} on file</p>
        </div>
      </div>
      <div className="people-layout">
        <PatientBrowser
          patients={patients.map((p) => ({
            id: p.id,
            name: p.name,
            displayId: p.displayId,
            phone: p.phone,
            gender: p.gender,
            photoPath: p.photoPath,
            aadhaarLast4: p.aadhaarLast4,
          }))}
        />
        <div className="patient-side">
        <section className="panel add-patient">
            <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Add new patient</h2>
            <form action={createPatientAction} className="form-grid">
              <div>
                <label>Full name</label>
                <input name="name" required />
              </div>
              <div>
                <label>Phone</label>
                <PhoneField />
              </div>
              <div>
                <label>Gender</label>
                <select name="gender">
                  <option value="">—</option>
                  <option value="F">Female</option>
                  <option value="M">Male</option>
                </select>
              </div>
              <div>
                <label>Group</label>
                <select name="groupId">
                  <option value="">None</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <button className="btn btn-solid" type="submit">
                Save file
              </button>
            </form>
          </section>
          <section className="panel group-line">
            <Link href="/desk/patients" className={group ? "chip" : "chip on"}>
              All {total}
            </Link>
            {groups.map((g) => (
              <Link key={g.id} href={`/desk/patients?group=${g.id}`} className={group === g.id ? "chip on" : "chip"}>
                {g.name} {g._count.patients}
              </Link>
            ))}
            <form action={addGroupAction}>
              <input name="name" placeholder="New group" required />
              <button className="btn btn-ghost" type="submit">
                Add group
              </button>
            </form>
          </section>
        </div>
      </div>
    </>
  );
}
