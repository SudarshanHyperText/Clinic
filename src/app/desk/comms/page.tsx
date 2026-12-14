import { format } from "date-fns";
import { sendMessageAction } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function CommsPage() {
  const session = await readSession();
  if (!session) return null;
  const clinic = await prisma.clinic.findUnique({ where: { id: session.clinicId } });
  const messages = await prisma.message.findMany({
    where: { clinicId: session.clinicId },
    orderBy: { createdAt: "desc" },
    take: 40,
  });
  const patients = await prisma.patient.findMany({
    where: { clinicId: session.clinicId },
    orderBy: { name: "asc" },
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Outreach</h1>
          <p className="sub">SMS credits on this seat: {clinic?.smsBalance ?? 0}</p>
        </div>
      </div>
      <div className="grid-2">
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Compose</h2>
          <p className="hint">
            Demo marks the note as sent and decrements the credit counter. On Hostinger, swap
            this action for MSG91 / WhatsApp.
          </p>
          <form action={sendMessageAction}>
            <label>Channel</label>
            <select name="channel">
              <option value="sms">SMS</option>
              <option value="email">Email</option>
            </select>
            <label>Kind</label>
            <select name="kind">
              <option value="confirm">Visit confirm</option>
              <option value="reminder">Reminder</option>
              <option value="followup">Follow-up</option>
              <option value="rx">Prescription</option>
              <option value="invoice">Bill</option>
              <option value="bulk">Bulk</option>
            </select>
            <label>Phone</label>
            <input name="toPhone" list="phones" />
            <datalist id="phones">
              {patients.map((p) => (
                <option key={p.id} value={p.phone}>
                  {p.name}
                </option>
              ))}
            </datalist>
            <label>Email</label>
            <input name="toEmail" type="email" />
            <label>Body</label>
            <textarea name="body" required placeholder="Green Canopy: your visit is tomorrow at 10:00." />
            <button className="btn btn-solid" style={{ marginTop: 12 }} type="submit">
              Log & send (demo)
            </button>
          </form>
        </section>
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Outbox</h2>
          {messages.map((m) => (
            <article key={m.id} style={{ marginBottom: 14 }}>
              <p className="muted">
                {format(m.createdAt, "d MMM HH:mm")} · {m.channel} · {m.kind} · {m.status}
              </p>
              <p style={{ margin: "4px 0" }}>{m.body}</p>
              <p className="hint">{m.toPhone || m.toEmail}</p>
            </article>
          ))}
        </section>
      </div>
    </>
  );
}
