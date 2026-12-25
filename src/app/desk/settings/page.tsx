import { format } from "date-fns";
import { PracticeSaveForm, SavePracticeButton } from "@/components/PracticeSaveForm";
import { StaffDesk } from "@/components/StaffDesk";
import { addDoctorAction, renameDoctorAction } from "@/lib/actions";
import { accessLeftText } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ doctors?: string }>;
}) {
  const session = await readSession();
  if (!session) return null;
  const { doctors: doctorNote } = await searchParams;
  const clinic = await prisma.clinic.findUnique({ where: { id: session.clinicId } });
  const doctors = await prisma.doctor.findMany({
    where: { clinicId: session.clinicId },
    orderBy: { name: "asc" },
  });
  const staff = await prisma.user.findMany({
    where: { clinicId: session.clinicId },
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, active: true },
  });
  if (!clinic) return null;

  const until =
    clinic.status === "active" && clinic.accessUntil
      ? ` · until ${format(clinic.accessUntil, "d MMM yyyy")}`
      : "";

  return (
    <>
      <p className="access-banner">
        {accessLeftText(clinic.status, clinic.accessUntil)}
        {until}
      </p>
      <div className="page-head">
        <div>
          <h1>Practice</h1>
          <p className="sub">Hours, auto IDs, clinicians, and staff.</p>
        </div>
      </div>
      <div className="grid-2">
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Identity & hours</h2>
          <PracticeSaveForm>
            <div>
              <label>Practice name</label>
              <input name="name" defaultValue={clinic.name} />
            </div>
            <div>
              <label>Phone</label>
              <input name="phone" defaultValue={clinic.phone || ""} />
            </div>
            <div>
              <label>Email</label>
              <input name="email" defaultValue={clinic.email || ""} />
            </div>
            <div>
              <label>City</label>
              <input name="city" defaultValue={clinic.city || ""} />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label>Address</label>
              <input name="address" defaultValue={clinic.address || ""} />
            </div>
            <div>
              <label>GSTIN</label>
              <input name="gstin" defaultValue={clinic.gstin || ""} />
            </div>
            <div>
              <label>
                <input
                  name="twoSessions"
                  type="checkbox"
                  defaultChecked={clinic.twoSessions}
                  style={{ width: "auto", marginRight: 8 }}
                />
                Two sessions a day
              </label>
            </div>
            <div>
              <label>Morning from</label>
              <input name="sessionOneStart" type="time" defaultValue={clinic.sessionOneStart} />
            </div>
            <div>
              <label>Morning to</label>
              <input name="sessionOneEnd" type="time" defaultValue={clinic.sessionOneEnd} />
            </div>
            <div>
              <label>Evening from</label>
              <input name="sessionTwoStart" type="time" defaultValue={clinic.sessionTwoStart} />
            </div>
            <div>
              <label>Evening to</label>
              <input name="sessionTwoEnd" type="time" defaultValue={clinic.sessionTwoEnd} />
            </div>
            <div>
              <label>Patient prefix</label>
              <input name="patientPrefix" defaultValue={clinic.patientPrefix} />
            </div>
            <div>
              <label>Invoice prefix</label>
              <input name="invoicePrefix" defaultValue={clinic.invoicePrefix} />
            </div>
            <div>
              <label>Receipt prefix</label>
              <input name="receiptPrefix" defaultValue={clinic.receiptPrefix} />
            </div>
            <SavePracticeButton />
          </PracticeSaveForm>
        </section>
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Clinicians</h2>
          {doctors.map((d) => (
            <form key={d.id} action={renameDoctorAction} className="doctor-edit">
              <span className="doctor-dot" style={{ background: d.color }} />
              <input name="name" defaultValue={d.name} required aria-label={`Name for ${d.name}`} />
              <input type="hidden" name="id" value={d.id} />
              <button className="btn btn-ghost" type="submit">
                Save
              </button>
              <span className="muted doctor-spec">{d.specialty}</span>
            </form>
          ))}
          {doctors.length >= 2 ? (
            <p className="muted">Two doctors is the limit for now.</p>
          ) : (
            <form action={addDoctorAction}>
              <label>Name</label>
              <input name="name" required />
              <label>Specialty</label>
              <input name="specialty" required />
              <label>Colour</label>
              <input name="color" type="color" defaultValue="#1f6b4a" />
              <label>Phone</label>
              <input name="phone" />
              <button className="btn btn-ghost" style={{ marginTop: 12 }} type="submit">
                Add clinician
              </button>
            </form>
          )}
          {doctorNote === "full" && doctors.length >= 2 ? (
            <p className="err">A third doctor cannot be added.</p>
          ) : null}
        </section>
      </div>
      <StaffDesk users={staff} />
    </>
  );
}
