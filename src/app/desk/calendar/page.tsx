import { addDays, format, startOfWeek } from "date-fns";
import Link from "next/link";
import { CalendarBoard } from "@/components/CalendarBoard";
import { ClashDialog } from "@/components/ClashDialog";
import { TodayBoard } from "@/components/TodayBoard";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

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
  searchParams: Promise<{ from?: string; clash?: string }>;
}) {
  const session = await readSession();
  if (!session) return null;
  const { from, clash } = await searchParams;
  const weekStart = startOfWeek(from ? new Date(from) : new Date(), { weekStartsOn: 1 });
  const weekEnd = addDays(weekStart, 7);
  const today0 = new Date();
  today0.setHours(0, 0, 0, 0);
  const today1 = addDays(today0, 1);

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

  const [doctors, patients, weekAppts, todayAppts] = await Promise.all([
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
  ]);

  const listed = todayAppts.filter((a) => a.status !== "cancelled");
  const counts = listed.length
    ? await prisma.appointment.groupBy({
        by: ["patientId"],
        where: {
          clinicId: session.clinicId,
          patientId: { in: listed.map((a) => a.patientId) },
        },
        _count: { _all: true },
      })
    : [];
  const visits = new Map(counts.map((c) => [c.patientId, c._count._all]));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Calendar</h1>
          <p className="sub">
            {format(weekStart, "d MMM")} – {format(addDays(weekStart, 6), "d MMM yyyy")} · click an
            empty cell to add a visit. Each doctor has a column.
          </p>
          {clash ? <ClashDialog from={from} /> : null}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link className="btn btn-ghost" href={`/desk/calendar?from=${format(addDays(weekStart, -7), "yyyy-MM-dd")}`}>
            Prev
          </Link>
          <Link className="btn btn-ghost" href="/desk/calendar">
            Today
          </Link>
          <Link className="btn btn-ghost" href={`/desk/calendar?from=${format(addDays(weekStart, 7), "yyyy-MM-dd")}`}>
            Next
          </Link>
        </div>
      </div>
      <div className="week-wrap">
        <CalendarBoard
          weekStartIso={format(weekStart, "yyyy-MM-dd")}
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
            patientName: a.patient.name,
            doctorId: a.doctorId,
            color: a.doctor.color,
            status: a.status,
          }))}
        />
        <TodayBoard
          defaultTime={format(new Date(), "HH:mm")}
          doctors={doctors.map((d) => ({ id: d.id, name: d.name }))}
          rows={listed.map((a) => ({
            id: a.id,
            time: format(a.startsAt, "h:mm a"),
            name: a.patient.name,
            doctor: /^dr\.?\s/i.test(a.doctor.name) ? a.doctor.name : `Dr. ${a.doctor.name}`,
            reason: a.notes,
            source: a.source,
            status: a.status,
            isNew: (visits.get(a.patientId) ?? 1) === 1,
          }))}
        />
      </div>
    </>
  );
}
