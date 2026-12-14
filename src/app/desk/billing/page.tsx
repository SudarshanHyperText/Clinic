import { InvoiceComposer, type RxOffer } from "@/components/InvoiceComposer";
import { collectPaymentAction } from "@/lib/actions";
import { paiseToInr } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";
import { statusLabel } from "@/lib/status";
import { format } from "date-fns";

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
  const [invoices, patients, inventory, encounters] = await Promise.all([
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
        <section className="panel ledger-list" style={{ overflowX: "auto" }}>
          <table className="table">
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
                return (
                  <tr key={inv.id}>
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
                      {inv.status !== "paid" ? (
                        <form action={collectPaymentAction} className="form-grid">
                          <input type="hidden" name="invoiceId" value={inv.id} />
                          <input
                            name="amount"
                            type="number"
                            defaultValue={Math.round((inv.totalPaise - inv.paidPaise) / 100)}
                          />
                          <select name="method">
                            <option value="cash">Cash</option>
                            <option value="upi">UPI</option>
                            <option value="card">Card</option>
                            <option value="gateway">Desk pay (test)</option>
                          </select>
                          <button className="btn btn-ghost" type="submit">
                            Collect
                          </button>
                        </form>
                      ) : (
                        <span className="muted">
                          {inv.payments[0] ? inv.payments[0].receiptId : "settled"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
        <section className="panel ledger-new">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>New invoice</h2>
          <p className="hint">
            Add from last prescription or Inventory. Stock drops when you save the bill, not when Rx is written.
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
          />
        </section>
      </div>
    </>
  );
}
