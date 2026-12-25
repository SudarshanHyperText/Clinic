import { notFound } from "next/navigation";
import { HistoryEditor } from "@/components/HistoryEditor";
import { PhoneField } from "@/components/PhoneField";
import { ProfileSaveForm, SaveProfileButton } from "@/components/ProfileSaveForm";
import { BLOOD_GROUPS } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { canSeeClinical } from "@/lib/roles";
import { readSession } from "@/lib/session";

export default async function PatientProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!patient) notFound();
  const clinical = canSeeClinical(session.role);
  const flags: string[] = clinical && patient.conditions ? JSON.parse(patient.conditions) : [];
  const bloodOptions = patient.bloodGroup && !BLOOD_GROUPS.includes(patient.bloodGroup as (typeof BLOOD_GROUPS)[number])
    ? [patient.bloodGroup, ...BLOOD_GROUPS]
    : [...BLOOD_GROUPS];
  const initials = patient.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <ProfileSaveForm>
      <input type="hidden" name="id" value={patient.id} />
      <section className="panel">
        <h2 style={{ marginTop: 0, fontSize: "1.1rem" }}>Edit profile</h2>
        <div className="form-grid two">
          <div>
            <label>Name</label>
            <input name="name" defaultValue={patient.name} required />
          </div>
          <div>
            <label>File id</label>
            <input defaultValue={patient.displayId} disabled />
          </div>
          <div>
            <label>Aadhaar last 4</label>
            <input name="aadhaarLast4" defaultValue={patient.aadhaarLast4 || ""} maxLength={4} />
          </div>
          <div>
            <label>Gender</label>
            <select name="gender" defaultValue={patient.gender || ""}>
              <option value="">—</option>
              <option value="F">Female</option>
              <option value="M">Male</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label>Date of birth</label>
            <input name="dob" type="date" defaultValue={patient.dob || ""} />
          </div>
          <div>
            <label>Anniversary</label>
            <input name="anniversary" type="date" defaultValue={patient.anniversary || ""} />
          </div>
          <div>
            <label>Blood group</label>
            <select name="bloodGroup" defaultValue={patient.bloodGroup || ""}>
              <option value="">—</option>
              {bloodOptions.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Referred by</label>
            <input name="referredBy" defaultValue={patient.referredBy || ""} />
          </div>
          <div>
            <label>Family</label>
            <input name="familyRelation" defaultValue={patient.familyRelation || ""} />
          </div>
          <div>
            <label>Language</label>
            <input name="language" defaultValue={patient.language || "English"} />
          </div>
          <div>
            <label>Primary mobile</label>
            <PhoneField defaultValue={patient.phone} />
          </div>
          <div>
            <label>Secondary mobile</label>
            <input name="secondaryPhone" defaultValue={patient.secondaryPhone || ""} />
          </div>
          <div>
            <label>Email</label>
            <input name="email" defaultValue={patient.email || ""} />
          </div>
          <div>
            <label>Allergies</label>
            <input name="allergies" defaultValue={patient.allergies || ""} />
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <label>Address</label>
            <input name="address" defaultValue={patient.address || ""} />
          </div>
        </div>
        <SaveProfileButton />
      </section>
      <aside style={{ display: "grid", gap: 16 }}>
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Photo</h2>
          <div className="photo-box">
            {patient.photoPath ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={patient.photoPath} alt={patient.name} />
            ) : (
              <span style={{ fontSize: "2rem", fontWeight: 700 }}>{initials}</span>
            )}
          </div>
          <label>Upload photo</label>
          <input name="photo" type="file" accept="image/*" />
          <p className="hint">JPG or PNG. Saved when you hit Save profile.</p>
        </section>
        {clinical ? (
          <section className="panel">
            <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Medical history</h2>
            <HistoryEditor saved={flags} />
            <label>Other history</label>
            <textarea name="otherHistory" defaultValue={patient.otherHistory || ""} />
          </section>
        ) : null}
      </aside>
    </ProfileSaveForm>
  );
}
