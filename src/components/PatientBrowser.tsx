"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type PatientCard = {
  id: string;
  name: string;
  displayId: string;
  phone: string;
  gender?: string | null;
  photoPath?: string | null;
  aadhaarLast4?: string | null;
};

function Card({ patient }: { patient: PatientCard }) {
  const initials = patient.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <Link href={`/desk/patients/${patient.id}`} className="person-card">
      {patient.photoPath ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={patient.photoPath} alt="" className="avatar-img" />
      ) : (
        <div className="avatar">{initials}</div>
      )}
      <strong>{patient.name}</strong>
      <span className="muted">
        {patient.gender === "F" ? "Female" : patient.gender === "M" ? "Male" : patient.gender || "—"}
      </span>
      <span className="muted">{patient.phone}</span>
      <span className="chip">{patient.displayId}</span>
    </Link>
  );
}

export function PatientBrowser({ patients }: { patients: PatientCard[] }) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = useMemo(() => {
    if (!needle) return patients;
    return patients.filter((p) =>
      [p.name, p.phone, p.displayId, p.aadhaarLast4 || ""].some((value) =>
        value.toLowerCase().includes(needle),
      ),
    );
  }, [needle, patients]);

  return (
    <section className="panel patient-column">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search patient"
        aria-label="Search patient"
      />
      <div className="patient-scroll">
        {shown.length === 0 ? (
          <p className="muted">{needle ? "No patients match." : "No patients yet."}</p>
        ) : null}
        {shown.map((patient) => (
          <Card key={patient.id} patient={patient} />
        ))}
      </div>
    </section>
  );
}
