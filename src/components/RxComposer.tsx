"use client";

import { useState } from "react";
import { savePrescriptionAction } from "@/lib/actions";

type Row = {
  drug: string;
  strength: string;
  unit: string;
  duration: string;
  durationUnit: string;
  morning: string;
  noon: string;
  night: string;
  food: string;
  instruction: string;
};

const empty = (): Row => ({
  drug: "",
  strength: "",
  unit: "mg",
  duration: "5",
  durationUnit: "day",
  morning: "1",
  noon: "0",
  night: "1",
  food: "",
  instruction: "",
});

export function RxComposer({
  patientId,
  doctors,
  medicines,
  prescriptionId,
  doctorId,
  advice,
  initialRows,
}: {
  patientId: string;
  doctors: { id: string; name: string }[];
  medicines: { name: string; unit: string }[];
  prescriptionId?: string;
  doctorId?: string;
  advice?: string;
  initialRows?: Row[];
}) {
  const [rows, setRows] = useState<Row[]>(initialRows?.length ? initialRows : [empty()]);

  return (
    <form action={savePrescriptionAction} className="panel">
      <input type="hidden" name="patientId" value={patientId} />
      {prescriptionId ? <input type="hidden" name="prescriptionId" value={prescriptionId} /> : null}
      <label>Clinician</label>
      <select name="doctorId" required defaultValue={doctorId}>
        {doctors.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
      {medicines.length === 0 ? (
        <p className="hint">
          No drugs in Inventory yet. Open Inventory, add a medicine under Drugs, then come back.
        </p>
      ) : null}
      {rows.map((row, i) => (
        <div
          key={i}
          className="form-grid two"
          style={{ marginBottom: 12, paddingBottom: 12, borderBottom: "1px solid var(--line)" }}
        >
          <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label style={{ margin: 0 }}>Line {i + 1}</label>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: "4px 10px", fontSize: "0.8rem" }}
              onClick={() => setRows((r) => (r.length === 1 ? [empty()] : r.filter((_, j) => j !== i)))}
            >
              Remove line
            </button>
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <label>Drug</label>
            <select
              name="drug"
              required
              value={row.drug}
              onChange={(e) => {
                const v = e.target.value;
                const match = medicines.find((m) => m.name === v);
                setRows((r) =>
                  r.map((x, j) =>
                    j === i ? { ...x, drug: v, unit: match?.unit || x.unit } : x,
                  ),
                );
              }}
            >
              <option value="">Select medicine</option>
              {medicines.map((m) => (
                <option key={m.name} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Strength</label>
            <input name="strength" defaultValue={row.strength} />
          </div>
          <div>
            <label>Unit</label>
            <select name="unit" value={row.unit} onChange={(e) => {
              const v = e.target.value;
              setRows((r) => r.map((x, j) => (j === i ? { ...x, unit: v } : x)));
            }}>
              <option>mg</option>
              <option>ml</option>
              <option>tab</option>
              <option>cap</option>
              <option>sachet</option>
            </select>
          </div>
          <div>
            <label>Duration</label>
            <input name="duration" defaultValue={row.duration} />
          </div>
          <div>
            <label>Duration unit</label>
            <select name="durationUnit" defaultValue={row.durationUnit || "day"}>
              <option value="day">day</option>
              <option value="week">week</option>
            </select>
          </div>
          <div>
            <label>Morning</label>
            <input name="morning" defaultValue={row.morning} />
          </div>
          <div>
            <label>Noon</label>
            <input name="noon" defaultValue={row.noon} />
          </div>
          <div>
            <label>Night</label>
            <input name="night" defaultValue={row.night} />
          </div>
          <div>
            <label>Food</label>
            <select name="food" defaultValue={row.food}>
              <option value="">—</option>
              <option>Before food</option>
              <option>After food</option>
            </select>
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <label>Instruction</label>
            <input name="instruction" defaultValue={row.instruction} />
          </div>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => setRows((r) => [...r, empty()])}
      >
        Add line
      </button>
      <label>Advice</label>
      <textarea name="advice" defaultValue={advice} placeholder="Plenty of fluids. Review if fever persists." />
      <button className="btn btn-solid" style={{ marginTop: 12 }} type="submit">
        {prescriptionId ? "Save changes" : "Save prescription"}
      </button>
    </form>
  );
}
