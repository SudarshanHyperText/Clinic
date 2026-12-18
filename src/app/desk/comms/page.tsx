import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function CommsPage() {
  const session = await readSession();
  if (!session) return null;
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
          <p className="comms-note">For now, it will take 3 working days to start this service.</p>
        </div>
      </div>
      <div className="grid-2">
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Compose</h2>
          <p className="hint">
            Demo marks the note as sent and decrements the credit counter. On Hostinger, swap
            this action for MSG91 / WhatsApp.
          </p>
          <form>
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
            <button className="btn btn-solid btn-locked" style={{ marginTop: 12 }} type="button" disabled>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <rect x="5" y="11" width="14" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
              Log & send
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
