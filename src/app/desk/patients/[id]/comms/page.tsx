import { format } from "date-fns";
import { notFound } from "next/navigation";
import { sendMessageAction } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function PatientCommsPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!patient) notFound();
  const messages = await prisma.message.findMany({
    where: { clinicId: session.clinicId, toPhone: patient.phone },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}>Communications</h1>
      <section className="panel">
        <form action={sendMessageAction}>
          <input type="hidden" name="toPhone" value={patient.phone} />
          <input type="hidden" name="channel" value="sms" />
          <label>Kind</label>
          <select name="kind">
            <option value="reminder">Reminder</option>
            <option value="followup">Follow-up</option>
            <option value="rx">Prescription</option>
          </select>
          <label>Body</label>
          <textarea name="body" required defaultValue={`${patient.name}, this is a note from the clinic.`} />
          <button className="btn btn-solid" style={{ marginTop: 12 }} type="submit">
            Send (demo)
          </button>
        </form>
      </section>
      <section className="panel" style={{ marginTop: 14 }}>
        {messages.map((m) => (
          <p key={m.id}>
            <span className="muted">{format(m.createdAt, "d MMM HH:mm")} · {m.kind}</span>
            <br />
            {m.body}
          </p>
        ))}
        {messages.length === 0 ? <p className="muted">No messages to this number yet.</p> : null}
      </section>
    </>
  );
}
