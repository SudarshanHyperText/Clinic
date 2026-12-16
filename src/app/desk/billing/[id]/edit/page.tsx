import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BillEditor } from "@/components/BillEditor";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

type Line = { label: string; qty?: number; unitPaise?: number; inventoryId?: string | null };

export default async function EditBillPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await readSession();
  if (!session) return null;
  const { id } = await params;
  const [invoice, services] = await Promise.all([
    prisma.invoice.findFirst({
      where: { id, clinicId: session.clinicId },
    }),
    prisma.serviceFee.findMany({
      where: { clinicId: session.clinicId },
      orderBy: { name: "asc" },
    }),
  ]);
  if (!invoice) notFound();
  if (invoice.paidPaise > 0) redirect(`/desk/billing/${invoice.id}`);
  const lines = JSON.parse(invoice.lines) as Line[];

  return (
    <>
      <p>
        <Link href={`/desk/billing/${invoice.id}`}>Back to bill</Link>
      </p>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500 }}>{invoice.displayId}</h1>
      <BillEditor
        invoiceId={invoice.id}
        services={services.map((service) => ({
          id: service.id,
          name: service.name,
          ratePaise: service.ratePaise,
        }))}
        initialLines={lines.map((line) => ({
          label: line.label,
          qty: line.qty || 1,
          rate: Math.round((line.unitPaise || 0) / 100),
          inventoryId: line.inventoryId || "",
        }))}
      />
    </>
  );
}
