"use client";

import Link from "next/link";
import { deletePrescriptionAction } from "@/lib/actions";

export function RxSlipRow({
  href,
  editHref,
  label,
  patientId,
  prescriptionId,
}: {
  href: string;
  editHref: string;
  label: string;
  patientId: string;
  prescriptionId: string;
}) {
  return (
    <div className="rx-row">
      <Link className="rx-row-open" href={href}>
        {label}
      </Link>
      <div className="rx-row-actions">
        <Link className="btn btn-ghost" href={editHref}>
          Edit
        </Link>
        <form
          action={deletePrescriptionAction}
          onSubmit={(event) => {
            if (!confirm("Delete this prescription?")) event.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={prescriptionId} />
          <input type="hidden" name="patientId" value={patientId} />
          <button className="btn btn-ghost" type="submit">
            Delete
          </button>
        </form>
      </div>
    </div>
  );
}
