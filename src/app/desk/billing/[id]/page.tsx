import { format } from "date-fns";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/PrintButton";
import { paiseToInr } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";
import { statusLabel } from "@/lib/status";

type Line = { label: string; qty?: number; amountPaise?: number; unitPaise?: number };

export default async function BillPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const invoice = await prisma.invoice.findFirst({
    where: { id, clinicId: session.clinicId },
    include: { patient: true, payments: true, clinic: true },
  });
  if (!invoice) notFound();
  const lines = JSON.parse(invoice.lines) as Line[];
  const due = invoice.totalPaise - invoice.paidPaise;

  return (
    <div className="rx-print panel">
      <p className="no-print">
        <Link href="/desk/billing">Back to ledger</Link>
        {" · "}
        <PrintButton />
        {invoice.paidPaise === 0 ? (
          <>
            {" · "}
            <Link href={`/desk/billing/${invoice.id}/edit`}>Edit</Link>
          </>
        ) : null}
      </p>
      <header>
        <div>
          <h1 style={{ margin: 0 }}>{invoice.clinic.name}</h1>
          <p className="muted">
            {[invoice.clinic.address, invoice.clinic.phone].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div>
          <strong>{invoice.displayId}</strong>
          <div className="muted">{format(invoice.createdAt, "d MMMM yyyy")}</div>
        </div>
      </header>
      <p>
        <strong>{invoice.patient.name}</strong> · {invoice.patient.displayId}
        {invoice.patient.phone ? ` · ${invoice.patient.phone}` : ""}
      </p>
      <table className="table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, i) => (
            <tr key={i}>
              <td>{line.label}</td>
              <td>{line.qty || 1}</td>
              <td>{paiseToInr(line.unitPaise || 0)}</td>
              <td>{paiseToInr(line.amountPaise || 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        <strong>Total {paiseToInr(invoice.totalPaise)}</strong>
        <br />
        Paid {paiseToInr(invoice.paidPaise)} · Due {paiseToInr(due)} · {statusLabel(invoice.status)}
      </p>
      {invoice.payments.length > 0 ? (
        <p className="muted">
          {invoice.payments.map((payment) => `${payment.receiptId} · ${payment.method}`).join(", ")}
        </p>
      ) : null}
    </div>
  );
}
