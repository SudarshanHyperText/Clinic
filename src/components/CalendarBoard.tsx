"use client";

import { addDays, format, parseISO } from "date-fns";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { bookSlotAction, moveAppointmentAction, setAppointmentStatus } from "@/lib/actions";
import { addClinicDays, clinicHm, clinicYmd, formatClinicTime } from "@/lib/clinicTime";
import { statusLabel } from "@/lib/status";

export type Doctor = { id: string; name: string; color: string };
export type Patient = { id: string; name: string; phone: string; displayId: string };
export type Appt = {
  id: string;
  startsAt: string;
  endsAt: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  color: string;
  status: string;
};

function patientMatches(patient: Patient, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [patient.name, patient.phone, patient.displayId].some((value) =>
    value.toLowerCase().includes(needle),
  );
}

function shortDoctor(name: string) {
  const parts = name.trim().split(/\s+/).filter((part) => !/^dr\.?$/i.test(part));
  return parts[0] || name;
}

function durationChoice(a: Appt) {
  const mins = Math.round((new Date(a.endsAt).getTime() - new Date(a.startsAt).getTime()) / 60000);
  return ["15", "20", "30", "45"].includes(String(mins)) ? String(mins) : "15";
}

function ScheduleTable({
  days,
  doctors,
  slots,
  placed,
  now,
  dayMode,
  onBook,
  onVisit,
}: {
  days: Date[];
  doctors: Doctor[];
  slots: { hour: number; minute: number }[];
  placed: { start: Map<string, { appt: Appt; span: number }>; skip: Set<string> };
  now: number;
  dayMode: boolean;
  onBook: (time: Date, doctorId: string) => void;
  onVisit: (appt: Appt) => void;
}) {
  return (
    <div className={dayMode ? "week-scroll day-scroll" : "week-scroll"}>
      <table className={dayMode ? "week-table day-table" : "week-table"}>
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
              <td className="time">{m === 0 ? format(new Date(2000, 0, 1, h, m), "h:mm a") : ""}</td>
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
                          style={{ background: hit.appt.color, minHeight: hit.span * (dayMode ? 40 : 32) }}
                          title={statusLabel(hit.appt.status)}
                          onClick={() => onVisit(hit.appt)}
                        >
                          {hit.appt.patientName}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="cell-btn"
                          aria-label={`Book ${doc.name} ${format(cell, "PP p")}`}
                          onClick={() => onBook(cell, doc.id)}
                        />
                      )}
                    </td>
                  );
                }),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CalendarBoard({
  weekStartIso,
  dayYmd,
  weekView,
  doctors,
  patients,
  appointments,
  slots,
  visit,
  onVisit,
}: {
  weekStartIso: string;
  dayYmd: string;
  weekView: boolean;
  doctors: Doctor[];
  patients: Patient[];
  appointments: Appt[];
  slots: { hour: number; minute: number }[];
  visit: Appt | null;
  onVisit: (appt: Appt | null) => void;
}) {
  const router = useRouter();
  const weekStart = parseISO(weekStartIso);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const dayDate = parseISO(dayYmd);
  const [slot, setSlot] = useState<{ time: Date; doctorId: string } | null>(null);
  const [choice, setChoice] = useState("");
  const [patientId, setPatientId] = useState("");
  const [patientQuery, setPatientQuery] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const touchX = useRef<number | null>(null);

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
  const matchedPatients = patients.filter((p) => patientMatches(p, patientQuery));
  const dayDoctors = doctorId ? doctors.filter((doc) => doc.id === doctorId) : doctors;
  const dayHref = (ymd: string, week = false) =>
    week ? `/desk/calendar?from=${ymd}&view=week` : `/desk/calendar?from=${ymd}`;

  useEffect(() => {
    if (visit) setChoice(visit.status);
  }, [visit]);

  function openBook(time: Date, nextDoctorId: string) {
    setPatientId("");
    setPatientQuery("");
    setSlot({ time, doctorId: nextDoctorId });
  }

  function openVisit(appt: Appt) {
    setChoice(appt.status);
    onVisit(appt);
  }

  function pickPatient(id: string) {
    setPatientId(id);
    const next = patients.find((p) => p.id === id);
    setPatientQuery(next ? next.name : "");
  }

  return (
    <div className={weekView ? "cal-board is-week" : "cal-board"}>
      <div className="cal-mobile-tools">
        <div className="cal-view-toggle">
          <a className={weekView ? "btn btn-ghost" : "btn btn-solid"} href={dayHref(dayYmd)}>
            Day
          </a>
          <a className={weekView ? "btn btn-solid" : "btn btn-ghost"} href={dayHref(dayYmd, true)}>
            Week
          </a>
        </div>
        {!weekView && doctors.length > 1 ? (
          <div className="cal-doc-chips">
            <button
              type="button"
              className={doctorId ? "cal-chip" : "cal-chip on"}
              onClick={() => setDoctorId("")}
            >
              All
            </button>
            {doctors.map((doc) => (
              <button
                key={doc.id}
                type="button"
                className={doctorId === doc.id ? "cal-chip on" : "cal-chip"}
                style={doctorId === doc.id ? { background: doc.color, borderColor: doc.color } : { color: doc.color }}
                onClick={() => setDoctorId(doc.id)}
              >
                {shortDoctor(doc.name)}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="cal-week">
        <ScheduleTable
          days={days}
          doctors={doctors}
          slots={slots}
          placed={placed}
          now={now}
          dayMode={false}
          onBook={openBook}
          onVisit={openVisit}
        />
      </div>

      <div
        className="cal-day"
        onTouchStart={(event) => {
          touchX.current = event.changedTouches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          if (slot || visit || touchX.current == null) return;
          const dx = (event.changedTouches[0]?.clientX ?? touchX.current) - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) < 60) return;
          router.push(dayHref(addClinicDays(dayYmd, dx < 0 ? 1 : -1)));
        }}
      >
        <ScheduleTable
          days={[dayDate]}
          doctors={dayDoctors.length ? dayDoctors : doctors}
          slots={slots}
          placed={placed}
          now={now}
          dayMode
          onBook={openBook}
          onVisit={openVisit}
        />
      </div>

      {slot ? (
        <div className="modal-back cal-modal-back" onClick={() => setSlot(null)}>
          <div className="modal cal-modal" onClick={(e) => e.stopPropagation()}>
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
              <input type="hidden" name="patientId" value={patientId} />
              <input
                value={patientQuery}
                onChange={(e) => {
                  setPatientQuery(e.target.value);
                  if (patientId) setPatientId("");
                }}
                placeholder="Search name, phone or file ID"
                aria-label="Search patient"
                autoComplete="off"
              />
              <div className="cal-patient-picks">
                <button
                  type="button"
                  className={patientId ? "cal-patient-pick" : "cal-patient-pick on"}
                  onClick={() => pickPatient("")}
                >
                  New person
                </button>
                {matchedPatients.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={patientId === p.id ? "cal-patient-pick on" : "cal-patient-pick"}
                    onClick={() => pickPatient(p.id)}
                  >
                    <strong>{p.name}</strong>
                    <span>
                      {p.displayId}
                      {p.phone ? ` · ${p.phone}` : ""}
                    </span>
                  </button>
                ))}
                {matchedPatients.length === 0 ? (
                  <p className="muted cal-patient-empty">No patients match.</p>
                ) : null}
              </div>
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
              <div className="cal-modal-actions">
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
        <div className="modal-back cal-modal-back" onClick={() => onVisit(null)}>
          <div className="modal cal-modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0, fontFamily: "var(--font-serif)", fontWeight: 500 }}>
              {visit.patientName}
            </h2>
            <p className="muted">
              {format(new Date(visit.startsAt), "EEEE d MMM")}, {formatClinicTime(new Date(visit.startsAt))} –{" "}
              {formatClinicTime(new Date(visit.endsAt))} · {statusLabel(visit.status)}
            </p>
            <Link className="btn btn-ghost cal-file-link" href={`/desk/patients/${visit.patientId}`}>
              Open file
            </Link>
            <form
              action={async (formData) => {
                await setAppointmentStatus(formData);
                onVisit(null);
              }}
            >
              <input type="hidden" name="id" value={visit.id} />
              <input type="hidden" name="status" value={choice} />
              <div className="cal-status-actions">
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
              <div className="cal-modal-actions">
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
              <div className="cal-modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => onVisit(null)}>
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
    </div>
  );
}
