import { format } from "date-fns";
import { notFound } from "next/navigation";
import { submitFeedbackAction } from "@/lib/actions";
import { paiseToInr } from "@/lib/money";
import { prisma } from "@/lib/prisma";

export default async function SharePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ thanks?: string }>;
}) {
  const { token } = await params;
  const { thanks } = await searchParams;
  const patient = await prisma.patient.findUnique({
    where: { shareToken: token },
    include: {
      clinic: true,
      encounters: {
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { doctor: true, prescriptions: true },
      },
      invoices: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });
  if (!patient) notFound();

  return (
    <div className="marketing" style={{ paddingBottom: 48 }}>
      <header className="marketing-nav">
        <div className="logo">
          <span className="mark">Vd</span>
          {patient.clinic.name}
        </div>
      </header>
      <div className="hero" style={{ paddingTop: 8 }}>
        <div>
          <p className="chip">Shared record</p>
          <h1>{patient.name}</h1>
          <p className="lede">
            File {patient.displayId}. This page is for the person in care — not a public
            directory.
          </p>
        </div>
        <div className="panel">
          {thanks ? <p className="chip">Thank you for the note.</p> : null}
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>How was the visit?</h2>
          <form action={submitFeedbackAction}>
            <input type="hidden" name="token" value={token} />
            <label>Stars</label>
            <select name="rating" defaultValue="5">
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <label>Comment</label>
            <textarea name="comment" />
            <button className="btn btn-solid" style={{ marginTop: 12 }} type="submit">
              Send to the desk
            </button>
          </form>
        </div>
      </div>
      <div className="feature-grid">
        {patient.encounters.map((e) => (
          <article key={e.id}>
            <p className="muted">
              {format(e.createdAt, "d MMM yyyy")} · {e.doctor.name}
            </p>
            <h3>{e.chiefComplaint || "Visit"}</h3>
            <p>{e.notes}</p>
            {e.prescriptions.map((rx) => (
              <p key={rx.id} className="hint">
                {rx.advice}
              </p>
            ))}
          </article>
        ))}
        {patient.invoices.map((inv) => (
          <article key={inv.id}>
            <h3>{inv.displayId}</h3>
            <p>
              {paiseToInr(inv.totalPaise)} · {inv.status}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
