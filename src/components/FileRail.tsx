"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type FileCounts = {
  appointments: number;
  comms: number;
  vitals: number;
  notes: number;
  plans: number;
  procedures: number;
  files: number;
  rx: number;
  invoices: number;
};

const GROUPS: { title: string; items: { key: string; label: string; suffix: string; count?: keyof FileCounts }[] }[] = [
  {
    title: "Patient",
    items: [
      { key: "profile", label: "Profile", suffix: "" },
      { key: "appointments", label: "Appointments", suffix: "/appointments", count: "appointments" },
    ],
  },
  {
    title: "EMR",
    items: [
      { key: "vitals", label: "Vital signs", suffix: "/vitals", count: "vitals" },
      { key: "rx", label: "Prescriptions", suffix: "/rx", count: "rx" },
      { key: "notes", label: "Clinical notes", suffix: "/notes", count: "notes" },
      { key: "plans", label: "Treatment plans", suffix: "/plans", count: "plans" },
      { key: "procedures", label: "Completed procedures", suffix: "/procedures", count: "procedures" },
      { key: "files", label: "Files", suffix: "/files", count: "files" },
      { key: "timeline", label: "Timeline", suffix: "/timeline" },
    ],
  },
  {
    title: "Billing",
    items: [{ key: "invoices", label: "Invoices", suffix: "/invoices", count: "invoices" }],
  },
  {
    title: "",
    items: [{ key: "comms", label: "Communications", suffix: "/comms", count: "comms" }],
  },
];

export function FileRail({
  id,
  name,
  displayId,
  gender,
  photoPath,
  counts,
  clinical = true,
}: {
  id: string;
  name: string;
  displayId: string;
  gender?: string | null;
  photoPath?: string | null;
  counts: FileCounts;
  clinical?: boolean;
}) {
  const pathname = usePathname();
  const base = `/desk/patients/${id}`;
  const groups = clinical
    ? GROUPS
    : [
        GROUPS[0],
        {
          title: "Care",
          items: [{ key: "vitals", label: "Vital signs", suffix: "/vitals", count: "vitals" as const }],
        },
        GROUPS[2],
        GROUPS[3],
      ];
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  function active(suffix: string) {
    const href = `${base}${suffix}`;
    if (!suffix) return pathname === base;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <aside className="file-rail no-print">
      <Link href="/desk/patients" className="muted" style={{ fontSize: "0.8rem" }}>
        ← All patients
      </Link>
      <div className="rail-person">
        {photoPath ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoPath} alt="" className="avatar-img" />
        ) : (
          <div className="avatar">{initials}</div>
        )}
        <div>
          <strong>{name}</strong>
          <div className="muted">
            {displayId}
            {gender ? ` · ${gender}` : ""}
          </div>
        </div>
      </div>
      <div className="rail-links">
        {groups.map((g) => (
          <div key={g.title} className="rail-group">
            {g.title ? <p className="rail-title">{g.title}</p> : null}
            {g.items.map((item) => (
              <Link
                key={item.key}
                href={`${base}${item.suffix}`}
                className={active(item.suffix) ? "active" : ""}
              >
                <span>{item.label}</span>
                {item.count ? <em>{counts[item.count]}</em> : null}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </aside>
  );
}
