"use client";

import { useState } from "react";
import { CalendarBoard, type Appt, type Doctor, type Patient } from "@/components/CalendarBoard";
import { TodayBoard, type DayVisit } from "@/components/TodayBoard";
import type { ClinicHours } from "@/lib/clinicTime";

export function CalendarDesk({
  weekStartIso,
  dayYmd,
  weekView,
  doctors,
  patients,
  appointments,
  slots,
  defaultTime,
  hours,
  rows,
  dayRows,
  dayLabel,
}: {
  weekStartIso: string;
  dayYmd: string;
  weekView: boolean;
  doctors: Doctor[];
  patients: Patient[];
  appointments: Appt[];
  slots: { hour: number; minute: number }[];
  defaultTime: string;
  hours: ClinicHours;
  rows: DayVisit[];
  dayRows: DayVisit[];
  dayLabel: string;
}) {
  const [visit, setVisit] = useState<Appt | null>(null);

  return (
    <>
      <CalendarBoard
        weekStartIso={weekStartIso}
        dayYmd={dayYmd}
        weekView={weekView}
        doctors={doctors}
        patients={patients}
        appointments={appointments}
        slots={slots}
        visit={visit}
        onVisit={setVisit}
      />
      <TodayBoard
        defaultTime={defaultTime}
        hours={hours}
        doctors={doctors.map((d) => ({ id: d.id, name: d.name }))}
        rows={rows}
        dayRows={dayRows}
        dayLabel={dayLabel}
        onOpenVisit={(row) =>
          setVisit({
            id: row.id,
            startsAt: row.startsAt,
            endsAt: row.endsAt,
            patientId: row.patientId,
            patientName: row.name,
            doctorId: row.doctorId,
            color: row.color,
            status: row.status,
          })
        }
      />
    </>
  );
}
