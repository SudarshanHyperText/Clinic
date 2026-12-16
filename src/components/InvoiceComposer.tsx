"use client";

import { useMemo, useState } from "react";
import { addServiceFeeAction, createInvoiceAction } from "@/lib/actions";

export type RxOffer = {
  patientId: string;
  drug: string;
  qty: number;
  inventoryId: string | null;
  rateRupees: number;
  stock: number;
};

export type StockItem = {
  id: string;
  name: string;
  kind: string;
  qty: number;
  costPaise: number;
};

type Line = {
  label: string;
  qty: number;
  rate: number;
  inventoryId: string;
};

export function InvoiceComposer({
  patients,
  inventory,
  rxOffers,
  services,
}: {
  patients: { id: string; name: string }[];
  inventory: StockItem[];
  rxOffers: RxOffer[];
  services: { id: string; name: string; ratePaise: number }[];
}) {
  const [patientId, setPatientId] = useState(patients[0]?.id || "");
  const [tab, setTab] = useState<"rx" | "stock" | "extra">("rx");
  const [lines, setLines] = useState<Line[]>([]);

  const rxForPatient = useMemo(
    () => rxOffers.filter((r) => r.patientId === patientId),
    [rxOffers, patientId],
  );

  function addLine(line: Line) {
    setLines((cur) => {
      const i = cur.findIndex(
        (x) => x.label === line.label && x.inventoryId === line.inventoryId,
      );
      if (i < 0) return [...cur, line];
      const next = [...cur];
      next[i] = { ...next[i], qty: next[i].qty + line.qty };
      return next;
    });
  }

  const total = lines.reduce((s, l) => s + l.qty * l.rate, 0);

  return (
    <form action={createInvoiceAction}>
      <input type="hidden" name="patientId" value={patientId} />
      {lines.map((l, i) => (
        <span key={`${l.label}-${i}`}>
          <input type="hidden" name="label" value={l.label} />
          <input type="hidden" name="qty" value={String(l.qty)} />
          <input type="hidden" name="rate" value={String(l.rate)} />
          <input type="hidden" name="inventoryId" value={l.inventoryId} />
        </span>
      ))}

      <label>Person</label>
      <select
        value={patientId}
        onChange={(e) => {
          setPatientId(e.target.value);
          setLines([]);
        }}
        required
      >
        {patients.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>

      <div style={{ display: "flex", gap: 6, margin: "12px 0", flexWrap: "wrap" }}>
        <button type="button" className={`btn ${tab === "rx" ? "btn-solid" : "btn-ghost"}`} onClick={() => setTab("rx")}>
          Prescriptions
        </button>
        <button type="button" className={`btn ${tab === "stock" ? "btn-solid" : "btn-ghost"}`} onClick={() => setTab("stock")}>
          Inventory
        </button>
        <button type="button" className={`btn ${tab === "extra" ? "btn-solid" : "btn-ghost"}`} onClick={() => setTab("extra")}>
          Service
        </button>
      </div>

      {tab === "rx" ? (
        <div>
          <p className="hint">Latest Rx for this person. Stock shown if the drug is in Inventory.</p>
          {rxForPatient.length === 0 ? <p className="muted">No prescription on file.</p> : null}
          {rxForPatient.map((r, i) => (
            <p key={i} style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
              <span>
                {r.drug} × {r.qty}
                <span className="muted">
                  {" "}
                  {r.inventoryId
                    ? r.stock <= 0
                      ? " · no stock"
                      : ` · stock ${r.stock}${r.rateRupees ? ` · ₹${r.rateRupees}` : ""}`
                    : " · not sold here"}
                </span>
              </span>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: "4px 10px" }}
                onClick={() =>
                  addLine({
                    label: r.drug,
                    qty: r.qty,
                    rate: r.rateRupees,
                    inventoryId: r.inventoryId || "",
                  })
                }
              >
                Add
              </button>
            </p>
          ))}
        </div>
      ) : null}

      {tab === "stock" ? (
        <div>
          {inventory.map((it) => (
            <p key={it.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
              <span>
                {it.name}
                <span className="muted">
                  {" "}
                  · {it.kind} · stock {it.qty}
                  {it.costPaise ? ` · ₹${Math.round(it.costPaise / 100)}` : " · no sale price yet"}
                </span>
              </span>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: "4px 10px" }}
                disabled={it.qty <= 0}
                onClick={() =>
                  addLine({
                    label: it.name,
                    qty: 1,
                    rate: Math.round(it.costPaise / 100) || 0,
                    inventoryId: it.id,
                  })
                }
              >
                Add
              </button>
            </p>
          ))}
        </div>
      ) : null}

      {tab === "extra" ? (
        <ServicePicker
          services={services}
          onAdd={(label, rate) => addLine({ label, qty: 1, rate, inventoryId: "" })}
        />
      ) : null}

      <h3 style={{ fontSize: "0.95rem", marginTop: 16 }}>Bill lines</h3>
      {lines.length === 0 ? <p className="muted">Nothing added yet.</p> : null}
      {lines.map((l, i) => (
        <p key={i} className="form-grid two" style={{ alignItems: "end" }}>
          <span>
            {l.label}
            {l.inventoryId ? <span className="muted"> · from inventory</span> : null}
          </span>
          <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input
              type="number"
              min={1}
              value={l.qty}
              aria-label={`${l.label} qty`}
              onChange={(e) =>
                setLines((cur) =>
                  cur.map((x, j) => (j === i ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x)),
                )
              }
              style={{ width: 64 }}
            />
            <span>× ₹</span>
            <input
              type="number"
              min={0}
              value={l.rate}
              aria-label={`${l.label} price`}
              onChange={(e) =>
                setLines((cur) =>
                  cur.map((x, j) => (j === i ? { ...x, rate: Number(e.target.value) || 0 } : x)),
                )
              }
              style={{ width: 80 }}
            />
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: "4px 10px" }}
              onClick={() => setLines((cur) => cur.filter((_, j) => j !== i))}
            >
              Remove
            </button>
          </span>
        </p>
      ))}
      <p>
        <strong>Total ₹{total}</strong>
      </p>
      <button className="btn btn-solid" type="submit" disabled={lines.length === 0}>
        Save invoice
      </button>
    </form>
  );
}

function ServicePicker({
  services,
  onAdd,
}: {
  services: { id: string; name: string; ratePaise: number }[];
  onAdd: (label: string, rate: number) => void;
}) {
  const [serviceId, setServiceId] = useState(services[0]?.id || "");
  const [name, setName] = useState("");
  const [rate, setRate] = useState("");
  const [saving, setSaving] = useState(false);
  const selected = services.find((service) => service.id === serviceId) || services[0];

  async function saveService() {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    const data = new FormData();
    data.set("name", trimmed);
    data.set("rate", rate || "0");
    await addServiceFeeAction(data);
    setName("");
    setRate("");
    setSaving(false);
  }

  return (
    <div>
      <label>Saved service</label>
      {services.length === 0 ? (
        <p className="muted">No services yet. Save one below, then pick it from this list.</p>
      ) : (
        <div className="service-pick">
          <select value={selected?.id || ""} onChange={(e) => setServiceId(e.target.value)}>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name} · ₹{Math.round(service.ratePaise / 100)}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!selected}
            onClick={() =>
              selected && onAdd(selected.name, Math.round(selected.ratePaise / 100))
            }
          >
            Add
          </button>
        </div>
      )}
      <p className="hint">Save a charge once. Next bills can pick it from the list.</p>
      <div className="form-grid two">
        <div>
          <label>New service</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Bed, nursing, visit" />
        </div>
        <div>
          <label>₹</label>
          <input value={rate} onChange={(e) => setRate(e.target.value)} type="number" min={0} />
        </div>
      </div>
      <button type="button" className="btn btn-ghost" disabled={saving || !name.trim()} onClick={saveService}>
        {saving ? "Saving…" : "Save service"}
      </button>
    </div>
  );
}
