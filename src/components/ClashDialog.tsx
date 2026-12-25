"use client";

import { useRouter } from "next/navigation";

export function ClashDialog({ href }: { href: string }) {
  const router = useRouter();

  return (
    <div className="modal-back clash-back" role="alertdialog" aria-modal="true" aria-labelledby="clash-title">
      <div className="modal clash-modal">
        <p id="clash-title">That clinician already has a visit in this time.</p>
        <button
          className="btn btn-solid"
          type="button"
          autoFocus
          onClick={() => router.replace(href)}
        >
          OK
        </button>
      </div>
    </div>
  );
}
