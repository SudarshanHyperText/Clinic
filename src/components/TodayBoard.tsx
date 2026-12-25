"use client";

import { useEffect, useState } from "react";
import { PhoneField } from "@/components/PhoneField";
import { walkInAction } from "@/lib/actions";
import { clinicHoursLabel, clinicMinuteOptions, timeInClinicHours, type ClinicHours } from "@/lib/clinicTime";

export type DayVisit = {
  id: string;
  time: string;
  name: string;
  doctor: string;
  reason: string | null;
  source: string;
  status: string;
  isNew: boolean;
  startsAt: string;
  endsAt: string;
  patientId: string;
  doctorId: string;
  color: string;
};

type Doctor = { id: string; name: string };

function DayCounts({ rows, label }: { rows: DayVisit[]; label: string }) {
  const waiting = rows.filter((r) => r.status === "waiting").length;
  const engaged = rows.filter((r) => r.status === "engaged").length;
  return (
    <div className="day-counts">
      <div>
        <span>{label}</span>
        <strong className="n-today">{rows.length}</strong>
      </div>
      <div>
        <span>Waiting</span>
        <strong className="n-wait">{waiting}</strong>
      </div>
      <div>
        <span>Engaged</span>
        <strong className="n-busy">{engaged}</strong>
      </div>
    </div>
  );
}

function DayList({
  rows,
  tab,
  now,
  onOpenVisit,
}: {
  rows: DayVisit[];
  tab: "all" | "online" | "offline";
  now: number;
  onOpenVisit: (row: DayVisit) => void;
}) {
  const visible = rows.filter((r) => {
    if (tab === "online") return r.source === "online";
    if (tab === "offline") return r.source !== "online";
    return true;
  });
  return (
    <div className="day-list">
      {visible.map((a) => (
        <button
          type="button"
          className={new Date(a.endsAt).getTime() < now ? "day-row past" : "day-row"}
          key={a.id}
          onClick={() => onOpenVisit(a)}
        >
          <div className="day-time">{a.time}</div>
          <div>
            <div className="day-name">
              {a.name}
              {a.isNew ? <span className="new-mark">N</span> : null}
            </div>
            <div className="day-reason">{a.reason || "Visit reason not specified"}</div>
            <div className="day-doc">{a.doctor}</div>
          </div>
        </button>
      ))}
    </div>
  );
}

export function TodayBoard({
  rows,
  dayRows,
  dayLabel = "Today",
  doctors,
  defaultTime,
  hours,
  onOpenVisit,
}: {
  rows: DayVisit[];
  dayRows?: DayVisit[];
  dayLabel?: string;
  doctors: Doctor[];
  defaultTime: string;
  hours: ClinicHours;
  onOpenVisit: (row: DayVisit) => void;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"all" | "online" | "offline">("all");
  const [now, setNow] = useState(() => Date.now());
  const [hoursError, setHoursError] = useState(false);
  const timeOptions = clinicMinuteOptions(hours);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const mobileRows = dayRows ?? rows;

  return (
    <aside className="day-board">
      <button className="walkin-toggle" type="button" onClick={() => setOpen((v) => !v)}>
        Add Walk-in Appointment
      </button>
      {open ? (
        <form
          className="walkin-form"
          action={walkInAction}
          onSubmit={(event) => {
            const time = String(new FormData(event.currentTarget).get("time") || "");
            if (!timeInClinicHours(time, hours)) {
              event.preventDefault();
              setHoursError(true);
              return;
            }
            setHoursError(false);
          }}
        >
          <label>Patient name</label>
          <input name="name" required />
          <label>Time</label>
          <select
            name="time"
            required
            defaultValue={timeOptions.includes(defaultTime) ? defaultTime : timeOptions[0]}
          >
            {timeOptions.map((hm) => {
              const [hour, minute] = hm.split(":").map(Number);
              const label = new Date(2000, 0, 1, hour, minute).toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              });
              return (
                <option key={hm} value={hm}>
                  {label}
                </option>
              );
            })}
          </select>
          <p className="hint">Clinic hours: {clinicHoursLabel(hours)}</p>
          {hoursError ? <p className="err">Pick a time inside clinic hours.</p> : null}
          <label>Phone number</label>
          <PhoneField required={false} />
          <label>Doctor</label>
          <select name="doctorId" required>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <label>Reason to meet</label>
          <input name="reason" placeholder="Optional" />
          <button className="btn btn-solid" type="submit">
            Add walk-in
          </button>
        </form>
      ) : null}
      <div className="day-tabs">
        {(
          [
            ["all", "All"],
            ["online", "Online"],
            ["offline", "Offline"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={tab === value ? "on" : ""}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="day-desktop">
        <DayCounts rows={rows} label="Today" />
        <DayList rows={rows} tab={tab} now={now} onOpenVisit={onOpenVisit} />
      </div>
      <div className="day-mobile">
        <DayCounts rows={mobileRows} label={dayLabel} />
        <DayList rows={mobileRows} tab={tab} now={now} onOpenVisit={onOpenVisit} />
      </div>
    </aside>
  );
}
