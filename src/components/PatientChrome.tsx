import Link from "next/link";

export function PatientChrome({
  id,
  name,
  displayId,
  gender,
  conditions,
  active,
  children,
}: {
  id: string;
  name: string;
  displayId: string;
  gender?: string | null;
  conditions?: string | null;
  active: string;
  children: React.ReactNode;
}) {
  const flags: string[] = conditions ? JSON.parse(conditions) : [];
  const links = [
    ["profile", "Profile", ""],
    ["notes", "Clinical notes", "/notes"],
    ["files", "Files", "/files"],
    ["rx", "Prescriptions", "/rx"],
  ] as const;

  return (
    <>
      <div className="page-head">
        <div>
          <p className="muted">
            <Link href="/desk/patients">Patients</Link> / {displayId}
          </p>
          <h1>{name}</h1>
          <p className="sub">
            {gender || "—"}
            {flags.length ? ` · ${flags.join(", ")}` : ""}
          </p>
        </div>
      </div>
      <div className="file-layout">
        <nav className="file-subnav panel" style={{ padding: 10 }}>
          {links.map(([key, label, suffix]) => (
            <Link
              key={key}
              href={`/desk/patients/${id}${suffix}`}
              className={active === key ? "active" : ""}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div>{children}</div>
      </div>
    </>
  );
}
