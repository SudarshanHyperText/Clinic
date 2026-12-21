"use client";

import { useState } from "react";
import { updateInvoiceAction } from "@/lib/actions";

type Line = {
  label: string;
  qty: number;
  rate: number;
  inventoryId: string;
};

export function BillEditor({
  invoiceId,
  initialLines,
  services,
}: {
  invoiceId: string;
  initialLines: Line[];
  services: { id: string; name: string; ratePaise: number }[];
}) {
  const [lines, setLines] = useState<Line[]>(initialLines);
  const [serviceId, setServiceId] = useState(services[0]?.id || "");
  const total = lines.reduce((sum, line) => sum + line.qty * line.rate, 0);

  function addService() {
    const service = services.find((item) => item.id === serviceId);
    if (!service) return;
    setLines((cur) => [
      ...cur,
      { label: service.name, qty: 1, rate: Math.round(service.ratePaise / 100), inventoryId: "" },
    ]);
  }

  return (
    <form action={updateInvoiceAction} className="panel bill-edit">
      <input type="hidden" name="id" value={invoiceId} />
      {lines.map((line, i) => (
        <span key={`${line.label}-${i}`}>
          <input type="hidden" name="label" value={line.label} />
          <input type="hidden" name="qty" value={String(line.qty)} />
          <input type="hidden" name="rate" value={String(line.rate)} />
          <input type="hidden" name="inventoryId" value={line.inventoryId} />
        </span>
      ))}
      {lines.length === 0 ? <p className="muted">Add at least one line.</p> : null}
      {lines.map((line, i) => (
        <div key={`${line.label}-${i}`} className="bill-edit-line">
          <strong>{line.label}</strong>
          <div className="bill-edit-qty">
            <input
              type="number"
              min={1}
              inputMode="numeric"
              value={line.qty}
              aria-label={`${line.label} qty`}
              onChange={(e) =>
                setLines((cur) =>
                  cur.map((item, j) =>
                    j === i ? { ...item, qty: Math.max(1, Number(e.target.value) || 1) } : item,
                  ),
                )
              }
            />
            <span className="bill-edit-times">× ₹</span>
            <input
              type="number"
              min={0}
              inputMode="decimal"
              value={line.rate}
              aria-label={`${line.label} rate`}
              onChange={(e) =>
                setLines((cur) =>
                  cur.map((item, j) => (j === i ? { ...item, rate: Number(e.target.value) || 0 } : item)),
                )
              }
            />
            <button
              type="button"
              className="btn btn-ghost bill-edit-remove"
              onClick={() => setLines((cur) => cur.filter((_, j) => j !== i))}
            >
              Remove
            </button>
          </div>
        </div>
      ))}
      {services.length > 0 ? (
        <div className="service-pick bill-edit-service">
          <select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name} · ₹{Math.round(service.ratePaise / 100)}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-ghost" onClick={addService}>
            Add service
          </button>
        </div>
      ) : (
        <p className="hint">Save a service from New invoice first, then it can be added here.</p>
      )}
      <div className="bill-edit-foot">
        <strong>Total ₹{total}</strong>
        <button className="btn btn-solid" type="submit" disabled={lines.length === 0}>
          Save bill
        </button>
      </div>
    </form>
  );
}
