import Link from "next/link";
import { CalendarDesk } from "@/components/CalendarDesk";
import { ClashDialog } from "@/components/ClashDialog";
import {
  addClinicDays,
  clinicDayStart,
  clinicHm,
  clinicWeekStartYmd,
  clampClinicTime,
  clinicYmd,
  formatClinicDay,
  formatClinicDayYear,
  formatClinicTime,
} from "@/lib/clinicTime";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

function calendarHref({
  from,
  week,
  paneCal,
}: {
  from?: string;
  week?: boolean;
  paneCal?: boolean;
}) {
  const query = new URLSearchParams();
  if (from) query.set("from", from);
  if (week) query.set("view", "week");
  if (paneCal) query.set("pane", "cal");
  const search = query.toString();
  return search ? `/desk/calendar?${search}` : "/desk/calendar";
}

function clinicSlots(clinic: {
  sessionOneStart: string;
  sessionOneEnd: string;
  twoSessions: boolean;
  sessionTwoStart: string;
  sessionTwoEnd: string;
}) {
  const windows: [string, string][] = [[clinic.sessionOneStart, clinic.sessionOneEnd]];
  if (clinic.twoSessions) windows.push([clinic.sessionTwoStart, clinic.sessionTwoEnd]);
  const slots: { hour: number; minute: number }[] = [];
  for (const [start, end] of windows) {
    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);
    let cur = Math.floor((sh * 60 + sm) / 15) * 15;
    const endMin = eh * 60 + em;
    while (cur < endMin) {
      slots.push({ hour: Math.floor(cur / 60), minute: cur % 60 });
      cur += 15;
    }
  }
  return slots;
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; clash?: string; view?: string; pane?: string }>;
}) {
  const session = await readSession();
  if (!session) return null;
  const { from, clash, view, pane } = await searchParams;
  const fromYmd = from && /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : clinicYmd();
  const weekView = view === "week";
  const paneCal = pane === "cal";
  const dayNavFrom = fromYmd === clinicYmd() ? undefined : fromYmd;
  const weekStartYmd = clinicWeekStartYmd(fromYmd);
  const weekStart = clinicDayStart(weekStartYmd);
  const weekEnd = clinicDayStart(addClinicDays(weekStartYmd, 7));
  const todayYmd = clinicYmd();
  const today0 = clinicDayStart(todayYmd);
  const today1 = clinicDayStart(addClinicDays(todayYmd, 1));
  const day0 = clinicDayStart(fromYmd);
  const day1 = clinicDayStart(addClinicDays(fromYmd, 1));

  const clinic = await prisma.clinic.findUnique({ where: { id: session.clinicId } });
  const slots = clinic
    ? clinicSlots(clinic)
    : clinicSlots({
        sessionOneStart: "09:00",
        sessionOneEnd: "14:00",
        twoSessions: true,
        sessionTwoStart: "17:00",
        sessionTwoEnd: "21:00",
      });

  const [doctors, patients, weekAppts, todayAppts, dayAppts] = await Promise.all([
    prisma.doctor.findMany({
      where: { clinicId: session.clinicId, active: true },
      orderBy: { name: "asc" },
    }),
    prisma.patient.findMany({
      where: { clinicId: session.clinicId },
      orderBy: { name: "asc" },
    }),
    prisma.appointment.findMany({
      where: {
        clinicId: session.clinicId,
        startsAt: { gte: weekStart, lt: weekEnd },
        status: { not: "cancelled" },
      },
      include: { patient: true, doctor: true },
    }),
    prisma.appointment.findMany({
      where: { clinicId: session.clinicId, startsAt: { gte: today0, lt: today1 } },
      include: { patient: true, doctor: true },
      orderBy: { startsAt: "asc" },
    }),
    fromYmd === todayYmd
      ? Promise.resolve(null)
      : prisma.appointment.findMany({
          where: { clinicId: session.clinicId, startsAt: { gte: day0, lt: day1 } },
          include: { patient: true, doctor: true },
          orderBy: { startsAt: "asc" },
        }),
  ]);

  const listed = todayAppts.filter((a) => a.status !== "cancelled" && a.status !== "completed");
  const dayListed = (dayAppts ?? todayAppts).filter((a) => a.status !== "cancelled" && a.status !== "completed");
  const visitIds = [...new Set([...listed, ...dayListed].map((a) => a.patientId))];
  const counts = visitIds.length
    ? await prisma.appointment.groupBy({
        by: ["patientId"],
        where: {
          clinicId: session.clinicId,
          patientId: { in: visitIds },
        },
        _count: { _all: true },
      })
    : [];
  const visits = new Map(counts.map((c) => [c.patientId, c._count._all]));
  const toRow = (a: (typeof listed)[number]) => ({
    id: a.id,
    time: formatClinicTime(a.startsAt),
    name: a.patient.name,
    doctor: /^dr\.?\s/i.test(a.doctor.name) ? a.doctor.name : `Dr. ${a.doctor.name}`,
    reason: a.notes,
    source: a.source,
    status: a.status,
    isNew: (visits.get(a.patientId) ?? 1) === 1,
    startsAt: a.startsAt.toISOString(),
    endsAt: a.endsAt.toISOString(),
    patientId: a.patientId,
    doctorId: a.doctorId,
    color: a.doctor.color,
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Calendar</h1>
          <p className="sub cal-sub-week">
            {formatClinicDay(weekStart)} – {formatClinicDayYear(clinicDayStart(addClinicDays(weekStartYmd, 6)))} · click an
            empty cell to add a visit. Each doctor has a column.
          </p>
          <p className="sub cal-sub-day">
            {paneCal
              ? `${formatClinicDayYear(day0)} · tap an empty slot to add a visit.`
              : `${formatClinicDayYear(day0)} · tap a name to open the visit.`}
          </p>
          {clash ? (
            <ClashDialog href={calendarHref({ from: fromYmd === clinicYmd() ? undefined : fromYmd, week: weekView, paneCal })} />
          ) : null}
        </div>
        <div className="cal-nav-week">
          <Link className="btn btn-ghost" href={`/desk/calendar?from=${addClinicDays(weekStartYmd, -7)}`}>
            Prev
          </Link>
          <Link className="btn btn-ghost" href="/desk/calendar">
            Today
          </Link>
          <Link className="btn btn-ghost" href={`/desk/calendar?from=${addClinicDays(weekStartYmd, 7)}`}>
            Next
          </Link>
        </div>
        <div className="cal-nav-day">
          <Link
            className="btn btn-ghost"
            href={calendarHref({
              from: addClinicDays(fromYmd, weekView ? -7 : -1),
              week: weekView,
              paneCal,
            })}
          >
            Prev
          </Link>
          <Link className="btn btn-ghost" href={calendarHref({ week: weekView, paneCal })}>
            Today
          </Link>
          <Link
            className="btn btn-ghost"
            href={calendarHref({
              from: addClinicDays(fromYmd, weekView ? 7 : 1),
              week: weekView,
              paneCal,
            })}
          >
            Next
          </Link>
        </div>
      </div>
      <div className={paneCal ? "week-wrap is-cal" : "week-wrap is-list"}>
        <CalendarDesk
          weekStartIso={weekStartYmd}
          dayYmd={fromYmd}
          weekView={weekView}
          paneCal={paneCal}
          listHref={calendarHref({ from: dayNavFrom, week: weekView })}
          calHref={calendarHref({ from: dayNavFrom, week: weekView, paneCal: true })}
          doctors={doctors.map((d) => ({ id: d.id, name: d.name, color: d.color }))}
          patients={patients.map((p) => ({
            id: p.id,
            name: p.name,
            phone: p.phone,
            displayId: p.displayId,
          }))}
          slots={slots}
          appointments={weekAppts.map((a) => ({
            id: a.id,
            startsAt: a.startsAt.toISOString(),
            endsAt: a.endsAt.toISOString(),
            patientId: a.patientId,
            patientName: a.patient.name,
            doctorId: a.doctorId,
            color: a.doctor.color,
            status: a.status,
          }))}
          defaultTime={clampClinicTime(clinicHm(), clinic || {
            sessionOneStart: "09:00",
            sessionOneEnd: "14:00",
            twoSessions: true,
            sessionTwoStart: "17:00",
            sessionTwoEnd: "21:00",
          })}
          hours={clinic || {
            sessionOneStart: "09:00",
            sessionOneEnd: "14:00",
            twoSessions: true,
            sessionTwoStart: "17:00",
            sessionTwoEnd: "21:00",
          }}
          rows={listed.map(toRow)}
          dayRows={dayListed.map(toRow)}
          dayLabel={fromYmd === todayYmd ? "Today" : formatClinicDay(day0)}
        />
      </div>
    </>
  );
}
