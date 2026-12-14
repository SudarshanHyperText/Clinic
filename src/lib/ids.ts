import { randomBytes } from "crypto";
import { prisma } from "./prisma";

export function shareToken() {
  return randomBytes(12).toString("hex");
}

export async function nextPatientId(clinicId: string) {
  const clinic = await prisma.clinic.update({
    where: { id: clinicId },
    data: { nextPatientSeq: { increment: 1 } },
  });
  const seq = clinic.nextPatientSeq - 1;
  return `${clinic.patientPrefix}-${seq}`;
}

export async function nextInvoiceId(clinicId: string) {
  const clinic = await prisma.clinic.update({
    where: { id: clinicId },
    data: { nextInvoiceSeq: { increment: 1 } },
  });
  const seq = clinic.nextInvoiceSeq - 1;
  return `${clinic.invoicePrefix}-${seq}`;
}

export async function nextReceiptId(clinicId: string) {
  const clinic = await prisma.clinic.update({
    where: { id: clinicId },
    data: { nextReceiptSeq: { increment: 1 } },
  });
  const seq = clinic.nextReceiptSeq - 1;
  return `${clinic.receiptPrefix}-${seq}`;
}
