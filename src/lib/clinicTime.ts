const TZ = "Asia/Kolkata";

function part(date: Date, type: Intl.DateTimeFormatPartTypes) {
  return (
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      weekday: "short",
    })
      .formatToParts(date)
      .find((item) => item.type === type)?.value || ""
  );
}

export function clinicYmd(date = new Date()) {
  return `${part(date, "year")}-${part(date, "month")}-${part(date, "day")}`;
}

export function clinicHm(date = new Date()) {
  return `${part(date, "hour")}:${part(date, "minute")}`;
}

export function clinicDayStart(ymd: string) {
  return new Date(`${ymd}T00:00:00+05:30`);
}

export function addClinicDays(ymd: string, days: number) {
  return clinicYmd(new Date(clinicDayStart(ymd).getTime() + days * 86_400_000));
}

export function clinicWeekStartYmd(ymd = clinicYmd()) {
  const start = clinicDayStart(ymd);
  const weekday = part(start, "weekday");
  const index = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(weekday);
  return addClinicDays(ymd, -(index < 0 ? 0 : index));
}

export function parseClinicLocal(value: string) {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return clinicDayStart(trimmed);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) return new Date(`${trimmed}:00+05:30`);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)) return new Date(`${trimmed}+05:30`);
  return new Date(trimmed);
}

export function formatClinicDay(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
  }).format(date);
}

export function formatClinicDayYear(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function minutesOf(hm: string) {
  const [hour, minute] = hm.split(":").map(Number);
  return hour * 60 + minute;
}

export type ClinicHours = {
  sessionOneStart: string;
  sessionOneEnd: string;
  twoSessions: boolean;
  sessionTwoStart: string;
  sessionTwoEnd: string;
};

export function timeInClinicHours(hm: string, hours: ClinicHours) {
  const mins = minutesOf(hm.slice(0, 5));
  const inside = (start: string, end: string) => mins >= minutesOf(start) && mins < minutesOf(end);
  if (inside(hours.sessionOneStart, hours.sessionOneEnd)) return true;
  return hours.twoSessions && inside(hours.sessionTwoStart, hours.sessionTwoEnd);
}

export function clinicHoursLabel(hours: ClinicHours) {
  const span = (start: string, end: string) => `${start}–${end}`;
  if (!hours.twoSessions) return span(hours.sessionOneStart, hours.sessionOneEnd);
  return `${span(hours.sessionOneStart, hours.sessionOneEnd)} and ${span(hours.sessionTwoStart, hours.sessionTwoEnd)}`;
}

export function clinicMinuteOptions(hours: ClinicHours) {
  const options: string[] = [];
  const add = (start: string, end: string) => {
    for (let mins = minutesOf(start); mins < minutesOf(end); mins++) {
      const hour = String(Math.floor(mins / 60)).padStart(2, "0");
      const minute = String(mins % 60).padStart(2, "0");
      options.push(`${hour}:${minute}`);
    }
  };
  add(hours.sessionOneStart, hours.sessionOneEnd);
  if (hours.twoSessions) add(hours.sessionTwoStart, hours.sessionTwoEnd);
  return options;
}

export function clampClinicTime(hm: string, hours: ClinicHours) {
  if (timeInClinicHours(hm, hours)) return hm.slice(0, 5);
  const mins = minutesOf(hm.slice(0, 5));
  if (mins < minutesOf(hours.sessionOneStart)) return hours.sessionOneStart;
  if (hours.twoSessions && mins < minutesOf(hours.sessionTwoStart)) return hours.sessionTwoStart;
  return hours.sessionOneStart;
}

export function formatClinicTime(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}
