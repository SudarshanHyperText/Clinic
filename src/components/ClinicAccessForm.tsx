"use client";

import { useActionState, useState } from "react";
import { saveClinicAccessAction } from "@/lib/actions";

export type ClinicAccessRow = {
  id: string;
  name: string;
  email: string;
  accessText: string;
};

function AccessSpan({ id }: { id: string }) {
  const [span, setSpan] = useState("keep");
  return (
    <div className="access-span">
      <select name={`span-${id}`} value={span} onChange={(event) => setSpan(event.target.value)}>
        <option value="keep">No change</option>
        <option value="30">1 month</option>
        <option value="365">1 year</option>
        <option value="custom">Custom days</option>
        <option value="stop">Stop access</option>
      </select>
      <input
        name={`days-${id}`}
        type="number"
        min={1}
        max={3650}
        placeholder="Days"
        disabled={span !== "custom"}
        required={span === "custom"}
      />
    </div>
  );
}

export function ClinicAccessForm({ clinics }: { clinics: ClinicAccessRow[] }) {
  const [state, action, pending] = useActionState(saveClinicAccessAction, null);
  return (
    <form action={action}>
      <table className="table">
        <thead>
          <tr>
            <th>Clinic</th>
            <th>Email</th>
            <th>Access left</th>
            <th>Set access</th>
          </tr>
        </thead>
        <tbody>
          {clinics.map((clinic) => (
            <tr key={clinic.id}>
              <td>{clinic.name}</td>
              <td>{clinic.email}</td>
              <td>
                <strong>{clinic.accessText}</strong>
              </td>
              <td>
                <AccessSpan id={clinic.id} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">1 month is 30 days. 1 year is 365 days. The count starts from today.</p>
      <div className="clinic-pin">
        <div>
          <label htmlFor="clinic-pin">PIN</label>
          <input
            id="clinic-pin"
            name="pin"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            pattern="[0-9]{4}"
            placeholder="4 digits"
            required
          />
        </div>
        <button className="btn btn-solid" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      {state?.error ? <p className="err">{state.error}</p> : null}
      {state?.saved ? <p className="hint">Saved.</p> : null}
    </form>
  );
}
