"use client";

import { useRouter } from "next/navigation";

export function ClashDialog({ from }: { from?: string }) {
  const router = useRouter();

  return (
    <div className="modal-back clash-back" role="alertdialog" aria-modal="true" aria-labelledby="clash-title">
      <div className="modal clash-modal">
        <p id="clash-title">That clinician already has a visit in this time.</p>
        <button
          className="btn btn-solid"
          type="button"
          autoFocus
          onClick={() => router.replace(from ? `/desk/calendar?from=${from}` : "/desk/calendar")}
        >
          OK
        </button>
      </div>
    </div>
  );
}
