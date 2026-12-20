"use client";

import { addDays, format, parseISO } from "date-fns";
import { useEffect, useMemo, useState } from "react";
import { bookSlotAction, moveAppointmentAction, setAppointmentStatus } from "@/lib/actions";
import { clinicHm, clinicYmd, formatClinicTime } from "@/lib/clinicTime";
import { statusLabel } from "@/lib/status";

type Doctor = { id: string; name: string; color: string };
type Patient = { id: string; name: string; phone: string; displayId: string };
type Appt = {
  id: string;
  startsAt: string;
  endsAt: string;
  patientName: string;
  doctorId: string;
  color: string;
  status: string;
};

function shortDoctor(name: string) {
  const parts = name.trim().split(/\s+/).filter((part) => !/^dr\.?$/i.test(part));
  return parts[0] || name;
}

function durationChoice(a: Appt) {
  const mins = Math.round((new Date(a.endsAt).getTime() - new Date(a.startsAt).getTime()) / 60000);
  return ["15", "20", "30", "45"].includes(String(mins)) ? String(mins) : "15";
}

export function CalendarBoard({
  weekStartIso,
  doctors,
  patients,
  appointments,
  slots,
}: {
  weekStartIso: string;
  doctors: Doctor[];
  patients: Patient[];
  appointments: Appt[];
  slots: { hour: number; minute: number }[];
}) {
  const weekStart = parseISO(weekStartIso);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const [slot, setSlot] = useState<{ time: Date; doctorId: string } | null>(null);
  const [visit, setVisit] = useState<Appt | null>(null);
  const [choice, setChoice] = useState("");
  const [patientId, setPatientId] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const placed = useMemo(() => {
    const start = new Map<string, { appt: Appt; span: number }>();
    const skip = new Set<string>();
    const slotMins = slots.map((s) => s.hour * 60 + s.minute);
    for (const a of appointments) {
      const from = new Date(a.startsAt);
      const to = new Date(a.endsAt);
      const end = to > from ? to : new Date(from.getTime() + 15 * 60 * 1000);
      const [fromHour, fromMinute] = clinicHm(from).split(":").map(Number);
      const [toHour, toMinute] = clinicHm(end).split(":").map(Number);
      const startMin = fromHour * 60 + Math.floor(fromMinute / 15) * 15;
      const endMin = toHour * 60 + toMinute;
      const covered = slotMins
        .map((mins, index) => ({ mins, index }))
        .filter((slot) => slot.mins >= startMin && slot.mins < endMin);
      const run = covered.length ? [covered[0]] : [];
      for (let i = 1; i < covered.length; i++) {
        if (covered[i].mins - covered[i - 1].mins !== 15) break;
        run.push(covered[i]);
      }
      if (!run.length) continue;
      const first = slots[run[0].index];
      const key = `${clinicYmd(from)}-${String(first.hour).padStart(2, "0")}-${String(first.minute).padStart(2, "0")}:${a.doctorId}`;
      if (start.has(key) || skip.has(key)) continue;
      start.set(key, { appt: a, span: run.length });
      for (const slot of run.slice(1)) {
        skip.add(
          `${clinicYmd(from)}-${String(slots[slot.index].hour).padStart(2, "0")}-${String(slots[slot.index].minute).padStart(2, "0")}:${a.doctorId}`,
        );
      }
    }
    return { start, skip };
  }, [appointments, slots]);

  const selected = patients.find((p) => p.id === patientId);

  return (
    <>
      <div className="week-scroll">
        <table className="week-table">
          <colgroup>
            <col className="time-col" />
            {days.flatMap((d) =>
              doctors.map((doc) => <col key={`${d.toISOString()}-${doc.id}`} className="doc-col" />),
            )}
          </colgroup>
          <thead>
            <tr>
              <th />
              {days.map((d) => (
                <th key={d.toISOString()} className="day-start" colSpan={Math.max(doctors.length, 1)}>
                  {format(d, "EEE d MMM")}
                </th>
              ))}
            </tr>
            {doctors.length > 1 ? (
              <tr>
                <th />
                {days.flatMap((d) =>
                  doctors.map((doc, docIndex) => (
                    <th
                      key={`${d.toISOString()}-${doc.id}`}
                      className={docIndex === 0 ? "doc-head day-start" : "doc-head"}
                      style={{ color: doc.color }}
                    >
                      {shortDoctor(doc.name)}
                    </th>
                  )),
                )}
              </tr>
            ) : null}
          </thead>
          <tbody>
            {slots.map(({ hour: h, minute: m }) => (
                <tr key={`${h}-${m}`}>
                  <td className="time">
                    {m === 0 ? format(new Date(2000, 0, 1, h, m), "h:mm a") : ""}
                  </td>
                  {days.flatMap((d) =>
                    doctors.map((doc, docIndex) => {
                    const cell = new Date(d);
                    cell.setHours(h, m, 0, 0);
                    const key = `${format(d, "yyyy-MM-dd")}-${String(h).padStart(2, "0")}-${String(m).padStart(2, "0")}:${doc.id}`;
                    if (placed.skip.has(key)) return null;
                    const hit = placed.start.get(key);
                    return (
                      <td key={key} className={docIndex === 0 ? "day-start" : undefined} rowSpan={hit?.span ?? 1}>
                        {hit ? (
                          <button
                            type="button"
                            className={
                              hit.appt.status === "completed" || new Date(hit.appt.endsAt).getTime() < now
                                ? "appt-pill past"
                                : "appt-pill"
                            }
                            style={{ background: hit.appt.color, minHeight: hit.span * 32 }}
                            title={statusLabel(hit.appt.status)}
                            onClick={() => {
                              setChoice(hit.appt.status);
                              setVisit(hit.appt);
                            }}
                          >
                            {hit.appt.patientName}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="cell-btn"
                            aria-label={`Book ${doc.name} ${format(cell, "PP p")}`}
                            onClick={() => {
                              setPatientId("");
                              setSlot({ time: cell, doctorId: doc.id });
                            }}
                          />
                        )}
                      </td>
                    );
                    })
                  )}
                </tr>
            ))}
          </tbody>
        </table>
      </div>

      {slot ? (
        <div className="modal-back" onClick={() => setSlot(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0, fontFamily: "var(--font-serif)", fontWeight: 500 }}>
              New visit
            </h2>
            <p className="muted">
              {format(slot.time, "EEEE d MMMM yyyy")} at {format(slot.time, "h:mm a")}
              {doctors.find((d) => d.id === slot.doctorId)?.name
                ? ` · ${doctors.find((d) => d.id === slot.doctorId)?.name}`
                : ""}
              . Type a new name to open a file, or pick someone already on the list.
            </p>
            <form action={bookSlotAction}>
              <input type="hidden" name="startsAt" value={format(slot.time, "yyyy-MM-dd'T'HH:mm")} />
              <input type="hidden" name="doctorId" value={slot.doctorId} />
              <label>Existing file (optional)</label>
              <select
                name="patientId"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
              >
                <option value="">New person</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.displayId}
                  </option>
                ))}
              </select>
              <div className="form-grid two">
                <div>
                  <label>Name</label>
                  <input name="name" required defaultValue={selected?.name || ""} key={patientId + "n"} />
                </div>
                <div>
                  <label>Mobile</label>
                  <input name="phone" defaultValue={selected?.phone || ""} key={patientId + "p"} />
                </div>
                <div>
                  <label>Email</label>
                  <input name="email" type="email" />
                </div>
                <div>
                  <label>Minutes</label>
                  <select name="duration" defaultValue="15">
                    <option value="15">15</option>
                    <option value="20">20</option>
                    <option value="30">30</option>
                    <option value="45">45</option>
                  </select>
                </div>
                <div>
                  <label>Notes</label>
                  <input name="notes" placeholder="Visit reason" />
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 16, justifyContent: "flex-end" }}>
                <button type="button" className="btn btn-ghost" onClick={() => setSlot(null)}>
                  Cancel
                </button>
                <button className="btn btn-solid" type="submit">
                  Save visit
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {visit ? (
        <div className="modal-back" onClick={() => setVisit(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0, fontFamily: "var(--font-serif)", fontWeight: 500 }}>
              {visit.patientName}
            </h2>
            <p className="muted">
              {format(new Date(visit.startsAt), "EEEE d MMM")}, {formatClinicTime(new Date(visit.startsAt))} –{" "}
              {formatClinicTime(new Date(visit.endsAt))} · {statusLabel(visit.status)}
            </p>
            <form
              action={async (formData) => {
                await setAppointmentStatus(formData);
                setVisit(null);
              }}
            >
              <input type="hidden" name="id" value={visit.id} />
              <input type="hidden" name="status" value={choice} />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {(
                  [
                    ["waiting", "In queue"],
                    ["engaged", "With doctor"],
                    ["completed", "Checked out"],
                    ["cancelled", "Cancel visit"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    className={choice === value ? "btn btn-solid" : "btn btn-ghost"}
                    type="button"
                    onClick={() => setChoice(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12, justifyContent: "flex-end" }}>
                <button className="btn btn-solid" type="submit" disabled={!choice || choice === visit.status}>
                  Save
                </button>
              </div>
            </form>
            <form action={moveAppointmentAction} style={{ marginTop: 16 }}>
              <input type="hidden" name="id" value={visit.id} />
              <label>Move to</label>
              <input
                type="datetime-local"
                name="startsAt"
                required
                defaultValue={`${clinicYmd(new Date(visit.startsAt))}T${clinicHm(new Date(visit.startsAt))}`}
              />
              <label>Minutes</label>
              <select name="duration" defaultValue={durationChoice(visit)} key={visit.id}>
                <option value="15">15</option>
                <option value="20">20</option>
                <option value="30">30</option>
                <option value="45">45</option>
              </select>
              <div style={{ display: "flex", gap: 8, marginTop: 16, justifyContent: "flex-end" }}>
                <button type="button" className="btn btn-ghost" onClick={() => setVisit(null)}>
                  Close
                </button>
                <button className="btn btn-solid" type="submit">
                  Move visit
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
