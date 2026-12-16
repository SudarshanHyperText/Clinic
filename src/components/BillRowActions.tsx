"use client";

import Link from "next/link";
import { collectPaymentAction, deleteInvoiceAction } from "@/lib/actions";

export function BillRowActions({
  id,
  dueRupees,
  canEdit,
}: {
  id: string;
  dueRupees: number;
  canEdit: boolean;
}) {
  return (
    <div className="bill-actions">
      <div className="bill-action-row">
        <Link className="btn btn-ghost" href={`/desk/billing/${id}`}>
          Print
        </Link>
        {dueRupees > 0 ? (
          <button className="btn btn-solid" type="submit" form={`collect-${id}`}>
            Collect
          </button>
        ) : null}
        {canEdit ? (
          <Link className="btn btn-ghost" href={`/desk/billing/${id}/edit`}>
            Edit
          </Link>
        ) : null}
        {canEdit ? (
          <form
            action={deleteInvoiceAction}
            onSubmit={(event) => {
              if (!confirm("Delete this bill?")) event.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={id} />
            <button className="btn btn-ghost" type="submit">
              Delete
            </button>
          </form>
        ) : null}
      </div>
      {dueRupees > 0 ? (
        <form id={`collect-${id}`} action={collectPaymentAction} className="bill-collect">
          <input type="hidden" name="invoiceId" value={id} />
          <input name="amount" type="number" min={1} defaultValue={dueRupees} aria-label="Amount" />
          <select name="method" aria-label="Payment method">
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
          </select>
        </form>
      ) : null}
    </div>
  );
}
