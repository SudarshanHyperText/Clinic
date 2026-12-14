"use client";

export function PrintButton() {
  return (
    <button className="btn btn-solid no-print" type="button" onClick={() => window.print()}>
      Print slip
    </button>
  );
}
