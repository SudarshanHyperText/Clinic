"use client";

import { useState } from "react";
import { saveClinicalNoteAction } from "@/lib/actions";
import { COMPLAINT_HINTS } from "@/lib/catalog";

export function NotesForm({
  patientId,
  doctors,
}: {
  patientId: string;
  doctors: { id: string; name: string }[];
}) {
  const [complaint, setComplaint] = useState("");
  return (
    <form action={saveClinicalNoteAction} className="panel">
      <input type="hidden" name="patientId" value={patientId} />
      <label>Clinician</label>
      <select name="doctorId" required>
        {doctors.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
      <label>Chief complaints</label>
      <input
        name="chiefComplaint"
        value={complaint}
        onChange={(e) => setComplaint(e.target.value)}
        placeholder="Fever, cough…"
      />
      <div className="hint-list" style={{ margin: "8px 0 12px" }}>
        {COMPLAINT_HINTS.map((h) => (
          <button
            key={h}
            type="button"
            onClick={() =>
              setComplaint((c) => (c ? `${c}, ${h}` : h))
            }
          >
            {h}
          </button>
        ))}
      </div>
      <label>Observations</label>
      <input name="observations" />
      <label>Investigations</label>
      <input name="investigations" />
      <label>Diagnoses</label>
      <input name="diagnoses" />
      <label>Notes</label>
      <textarea name="notes" />
      <label>Next follow-up</label>
      <input name="followUpOn" type="date" />
      <button className="btn btn-solid" style={{ marginTop: 14 }} type="submit">
        Save clinical note
      </button>
    </form>
  );
}
