import { format } from "date-fns";
import { notFound } from "next/navigation";
import { uploadDocumentAction } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function FilesPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
    include: { documents: { orderBy: { createdAt: "desc" } } },
  });
  if (!patient) notFound();

  return (
    <>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}>Files</h1>
      <section className="panel">
        <p className="hint">Labs, scans, old Rx — stays on this file for follow-ups.</p>
        <form action={uploadDocumentAction}>
          <input type="hidden" name="patientId" value={patient.id} />
          <label>Label</label>
          <input name="label" placeholder="CBC, X-ray, old Rx…" />
          <label>File</label>
          <input name="file" type="file" required />
          <button className="btn btn-solid" style={{ marginTop: 12 }} type="submit">
            Store document
          </button>
        </form>
      </section>
      <section className="panel" style={{ marginTop: 14 }}>
        {patient.documents.length === 0 ? (
          <p className="muted">Nothing uploaded yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Label</th>
                <th>File</th>
              </tr>
            </thead>
            <tbody>
              {patient.documents.map((d) => (
                <tr key={d.id}>
                  <td>{format(d.createdAt, "d MMM yyyy")}</td>
                  <td>{d.label}</td>
                  <td>
                    <a href={`/uploads/${d.storedName}`} target="_blank" rel="noreferrer">
                      {d.originalName}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
