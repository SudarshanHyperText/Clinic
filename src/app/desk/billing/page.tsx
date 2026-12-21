import Link from "next/link";
import { BillPayBar, BillRowActions } from "@/components/BillRowActions";
import { InvoiceComposer, type RxOffer } from "@/components/InvoiceComposer";
import { paiseToInr } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";
import { statusLabel } from "@/lib/status";
import { format } from "date-fns";
import { Fragment } from "react";

function rxUnits(item: {
  duration?: string;
  durationUnit?: string;
  morning?: string;
  noon?: string;
  night?: string;
}) {
  const perDay =
    (Number(item.morning) || 0) + (Number(item.noon) || 0) + (Number(item.night) || 0);
  const n = Math.max(1, Number(item.duration) || 1);
  const unit = item.durationUnit || "day";
  const days = unit === "week" ? n * 7 : unit === "month" ? n * 30 : n;
  return Math.max(1, Math.round(perDay * days) || n);
}

export default async function BillingPage() {
  const session = await readSession();
  if (!session) return null;
  const [invoices, patients, inventory, services, encounters] = await Promise.all([
    prisma.invoice.findMany({
      where: { clinicId: session.clinicId },
      include: { patient: true, payments: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.patient.findMany({
      where: { clinicId: session.clinicId },
      orderBy: { name: "asc" },
    }),
    prisma.inventoryItem.findMany({
      where: { clinicId: session.clinicId },
      orderBy: { name: "asc" },
    }),
    prisma.serviceFee.findMany({
      where: { clinicId: session.clinicId },
      orderBy: { name: "asc" },
    }),
    prisma.encounter.findMany({
      where: { patient: { clinicId: session.clinicId } },
      include: { prescriptions: true, patient: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const due = invoices.filter((i) => i.status !== "paid").reduce((s, i) => s + (i.totalPaise - i.paidPaise), 0);
  const collected = invoices.reduce((s, i) => s + i.paidPaise, 0);

  const rxOffers: RxOffer[] = [];
  const seen = new Set<string>();
  for (const enc of encounters) {
    for (const rx of enc.prescriptions) {
      const items = JSON.parse(rx.items) as {
        drug: string;
        duration?: string;
        durationUnit?: string;
        morning?: string;
        noon?: string;
        night?: string;
      }[];
      for (const item of items) {
        const key = `${enc.patientId}:${item.drug.toLowerCase()}`;
        if (seen.has(key) || !item.drug.trim()) continue;
        seen.add(key);
        const stock = inventory.find((s) => s.name.toLowerCase() === item.drug.toLowerCase());
        rxOffers.push({
          patientId: enc.patientId,
          drug: item.drug,
          qty: rxUnits(item),
          inventoryId: stock?.id || null,
          rateRupees: stock ? Math.round(stock.costPaise / 100) : 0,
          stock: stock?.qty ?? 0,
        });
      }
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Ledger</h1>
          <p className="sub">
            Collected {paiseToInr(collected)} · still due {paiseToInr(due)}
          </p>
        </div>
      </div>
      <div className="grid-2 ledger-grid">
        <section className="panel ledger-list">
          <div className="bill-cards">
            {invoices.map((inv) => {
              let billLines: { label: string; qty?: number }[] = [];
              try {
                billLines = JSON.parse(inv.lines) as { label: string; qty?: number }[];
              } catch {
                billLines = [];
              }
              const dueRupees = Math.max(0, Math.round((inv.totalPaise - inv.paidPaise) / 100));
              const lineText = billLines
                .slice(0, 3)
                .map((l) => `${l.label}${l.qty && l.qty > 1 ? ` ×${l.qty}` : ""}`)
                .join(", ");
              return (
                <article className="bill-card" key={inv.id}>
                  <div className="bill-card-top">
                    <strong>{inv.patient.name}</strong>
                    <div className="bill-card-meta">
                      <span className="bill-card-amount">{paiseToInr(inv.totalPaise)}</span>
                      <span className={inv.status === "paid" ? "chip" : "chip warn"}>
                        {statusLabel(inv.status)}
                      </span>
                    </div>
                  </div>
                  <div className="bill-card-sub">
                    <p className="muted">
                      {inv.displayId} · {format(inv.createdAt, "d MMM")} · paid {paiseToInr(inv.paidPaise)}
                    </p>
                    <Link className="btn btn-ghost bill-print-btn" href={`/desk/billing/${inv.id}`}>
                      Print
                    </Link>
                  </div>
                  {lineText ? <p className="muted">{lineText}</p> : null}
                  <BillRowActions id={inv.id} dueRupees={dueRupees} canEdit={inv.paidPaise === 0} />
                  <BillPayBar id={inv.id} dueRupees={dueRupees} />
                </article>
              );
            })}
          </div>
          <table className="table bill-table-desk">
            <thead>
              <tr>
                <th>Bill</th>
                <th>Person</th>
                <th>Total</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => {
                let billLines: { label: string; qty?: number }[] = [];
                try {
                  billLines = JSON.parse(inv.lines) as { label: string; qty?: number }[];
                } catch {
                  billLines = [];
                }
                const dueRupees = Math.max(0, Math.round((inv.totalPaise - inv.paidPaise) / 100));
                return (
                  <Fragment key={inv.id}>
                    <tr>
                      <td>
                        {inv.displayId}
                        <div className="muted">{format(inv.createdAt, "d MMM")}</div>
                      </td>
                      <td>
                        {inv.patient.name}
                        <div className="muted">
                          {billLines
                            .slice(0, 3)
                            .map((l) => `${l.label}${l.qty && l.qty > 1 ? ` ×${l.qty}` : ""}`)
                            .join(", ")}
                        </div>
                      </td>
                      <td>
                        {paiseToInr(inv.totalPaise)}
                        <div className="muted">paid {paiseToInr(inv.paidPaise)}</div>
                      </td>
                      <td>
                        <span className={inv.status === "paid" ? "chip" : "chip warn"}>
                          {statusLabel(inv.status)}
                        </span>
                      </td>
                      <td>
                        <BillRowActions
                          id={inv.id}
                          dueRupees={dueRupees}
                          canEdit={inv.paidPaise === 0}
                        />
                      </td>
                    </tr>
                    <tr className="bill-pay-row">
                      <td colSpan={5}>
                        <BillPayBar id={inv.id} dueRupees={dueRupees} />
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </section>
        <section className="panel ledger-new">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>New invoice</h2>
          <p className="hint">
            Prescription, drugs, supplies, or a saved service. Stock drops when you save the bill, not when the prescription is written.
          </p>
          <InvoiceComposer
            patients={patients.map((p) => ({ id: p.id, name: p.name }))}
            inventory={inventory.map((i) => ({
              id: i.id,
              name: i.name,
              kind: i.kind,
              qty: i.qty,
              costPaise: i.costPaise,
            }))}
            rxOffers={rxOffers}
            services={services.map((service) => ({
              id: service.id,
              name: service.name,
              ratePaise: service.ratePaise,
            }))}
          />
        </section>
      </div>
    </>
  );
}
