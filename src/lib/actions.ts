"use server";

import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { addDays, addMinutes } from "date-fns";
import { mkdir, writeFile } from "fs/promises";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import nodePath from "path";
import { deskPath, isAdminEmail } from "./access";
import { clinicHm, clinicYmd, parseClinicLocal, timeInClinicHours } from "./clinicTime";
import { nextInvoiceId, nextPatientId, nextReceiptId, shareToken } from "./ids";
import { rupeesToPaise } from "./money";
import { prisma } from "./prisma";
import { clearSessionCookie, readSession, requireOwner, requireSession, setSessionCookie } from "./session";

function refresh() {
  revalidatePath("/", "layout");
}

async function doctorBusy(
  clinicId: string,
  doctorId: string,
  startsAt: Date,
  endsAt: Date,
  ignoreId?: string,
) {
  const clash = await prisma.appointment.findFirst({
    where: {
      clinicId,
      doctorId,
      status: { notIn: ["cancelled", "no_show"] },
      startsAt: { lt: endsAt },
      endsAt: { gt: startsAt },
      ...(ignoreId ? { id: { not: ignoreId } } : {}),
    },
  });
  return Boolean(clash);
}

export async function loginAction(_prev: { error?: string } | null | undefined, formData: FormData) {
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") || "");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { error: "No desk account for that email." };
  if (!user.active) return { error: "This login is turned off. Ask the clinic owner." };
  if (!user.passwordHash) {
    return { error: "This account uses Google. Use Continue with Google." };
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return { error: "Password did not match." };
  await setSessionCookie({
    userId: user.id,
    clinicId: user.clinicId,
    name: user.name,
    role: user.role,
    email: user.email,
  });
  const clinic = await prisma.clinic.findUnique({
    where: { id: user.clinicId },
    select: { status: true, accessUntil: true },
  });
  redirect(deskPath(clinic, user.email));
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}

async function openDesk(user: {
  id: string;
  clinicId: string;
  name: string;
  role: string;
  email: string;
}) {
  await setSessionCookie({
    userId: user.id,
    clinicId: user.clinicId,
    name: user.name,
    role: user.role,
    email: user.email,
  });
  const clinic = await prisma.clinic.findUnique({
    where: { id: user.clinicId },
    select: { status: true, accessUntil: true },
  });
  redirect(deskPath(clinic, user.email));
}

export async function signupAction(
  _prev: { error?: string } | null | undefined,
  formData: FormData,
) {
  const name = String(formData.get("name") || "").trim();
  const clinicName = String(formData.get("clinicName") || "").trim();
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  if (name.length < 2 || clinicName.length < 2) {
    return { error: "Name and clinic name are required." };
  }
  if (!email.includes("@")) return { error: "Enter a valid email." };
  if (password.length < 8) return { error: "Password needs at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing?.googleId && !existing.passwordHash) {
    return { error: "This email already uses Google. Continue with Google." };
  }
  if (existing) return { error: "An account already exists for that email. Sign in instead." };
  const passwordHash = await bcrypt.hash(password, 10);
  const clinic = await prisma.clinic.create({
    data: {
      name: clinicName,
      email,
      plan: "solo",
      status: "pending",
      users: {
        create: {
          name,
          email,
          passwordHash,
          authProvider: "password",
          role: "OWNER",
        },
      },
      doctors: {
        create: {
          name: name.startsWith("Dr") ? name : `Dr. ${name}`,
          specialty: "General",
          color: "#163a72",
          email,
        },
      },
    },
    include: { users: true },
  });
  await openDesk(clinic.users[0]);
}

export async function forgotPasswordAction(
  _prev: { error?: string; resetUrl?: string } | null | undefined,
  formData: FormData,
) {
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { error: "No desk account for that email." };
  if (!user.active) return { error: "This login is turned off. Ask the clinic owner." };
  if (!user.passwordHash) {
    return { error: "This account uses Google. Continue with Google." };
  }
  const token = randomBytes(24).toString("hex");
  const resetTokenHash = createHash("sha256").update(token).digest("hex");
  await prisma.user.update({
    where: { id: user.id },
    data: { resetTokenHash, resetExpires: addMinutes(new Date(), 30) },
  });
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  return {
    resetUrl: `${base}/reset?token=${token}`,
  };
}

export async function resetPasswordAction(
  _prev: { error?: string } | null | undefined,
  formData: FormData,
) {
  const token = String(formData.get("token") || "");
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  if (password.length < 8) return { error: "Password needs at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };
  const resetTokenHash = createHash("sha256").update(token).digest("hex");
  const user = await prisma.user.findFirst({
    where: { resetTokenHash, resetExpires: { gt: new Date() } },
  });
  if (!user) return { error: "This reset link is invalid or expired." };
  if (!user.active) return { error: "This login is turned off. Ask the clinic owner." };
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(password, 10),
      authProvider: user.googleId ? user.authProvider : "password",
      resetTokenHash: null,
      resetExpires: null,
    },
  });
  await openDesk(user);
}

function tenDigitPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return /^\d{10}$/.test(digits) ? digits : "";
}

export async function createPatientAction(formData: FormData) {
  const session = await requireSession();
  const phone = tenDigitPhone(String(formData.get("phone") || ""));
  if (!phone) return;
  const displayId = await nextPatientId(session.clinicId);
  await prisma.patient.create({
    data: {
      clinicId: session.clinicId,
      displayId,
      name: String(formData.get("name") || "").trim(),
      phone,
      email: String(formData.get("email") || "") || null,
      gender: String(formData.get("gender") || "") || null,
      dob: String(formData.get("dob") || "") || null,
      aadhaarLast4: String(formData.get("aadhaarLast4") || "") || null,
      address: String(formData.get("address") || "") || null,
      bloodGroup: String(formData.get("bloodGroup") || "") || null,
      allergies: String(formData.get("allergies") || "") || null,
      medicalHistory: String(formData.get("medicalHistory") || "") || null,
      anniversary: String(formData.get("anniversary") || "") || null,
      referredBy: String(formData.get("referredBy") || "") || null,
      familyRelation: String(formData.get("familyRelation") || "") || null,
      language: String(formData.get("language") || "") || null,
      secondaryPhone: String(formData.get("secondaryPhone") || "") || null,
      conditions: JSON.stringify(formData.getAll("conditions").map(String)),
      otherHistory: String(formData.get("otherHistory") || "") || null,
      groupId: String(formData.get("groupId") || "") || null,
      shareToken: shareToken(),
    },
  });
  refresh();
  redirect("/desk/patients");
}

export async function createAppointmentAction(formData: FormData) {
  const session = await requireSession();
  const startsAt = parseClinicLocal(String(formData.get("startsAt")));
  const minutes = Number(formData.get("duration") || 20);
  await prisma.appointment.create({
    data: {
      clinicId: session.clinicId,
      patientId: String(formData.get("patientId")),
      doctorId: String(formData.get("doctorId")),
      startsAt,
      endsAt: addMinutes(startsAt, minutes),
      status: "booked",
      source: String(formData.get("source") || "desk"),
      notes: String(formData.get("notes") || "") || null,
    },
  });
  refresh();
  redirect("/desk/calendar");
}

export async function walkInAction(formData: FormData) {
  const session = await requireSession();
  const name = String(formData.get("name") || "").trim();
  const rawPhone = String(formData.get("phone") || "").trim();
  const phone = rawPhone ? tenDigitPhone(rawPhone) : "";
  const doctorId = String(formData.get("doctorId"));
  const reason = String(formData.get("reason") || "").trim();
  if (!name || !doctorId) return;
  if (rawPhone && !phone) return;
  const time = String(formData.get("time") || clinicHm()).slice(0, 5);
  const clinic = await prisma.clinic.findUnique({ where: { id: session.clinicId } });
  if (!clinic || !timeInClinicHours(time, clinic)) return;
  const startsAt = parseClinicLocal(`${clinicYmd()}T${time}`);
  const endsAt = addMinutes(startsAt, 20);
  if (await doctorBusy(session.clinicId, doctorId, startsAt, endsAt)) {
    redirect("/desk/calendar?clash=1");
  }
  const existing = phone
    ? await prisma.patient.findFirst({ where: { clinicId: session.clinicId, phone } })
    : null;
  const patientId = existing
    ? existing.id
    : (
        await prisma.patient.create({
          data: {
            clinicId: session.clinicId,
            displayId: await nextPatientId(session.clinicId),
            name,
            phone: phone || "—",
            shareToken: shareToken(),
          },
        })
      ).id;
  await prisma.appointment.create({
    data: {
      clinicId: session.clinicId,
      patientId,
      doctorId,
      startsAt,
      endsAt,
      status: "waiting",
      source: "walkin",
      checkedInAt: new Date(),
      notes: reason || null,
    },
  });
  refresh();
  redirect("/desk/calendar");
}

export async function setAppointmentStatus(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  if (!["waiting", "engaged", "completed", "cancelled"].includes(status)) return;
  const appt = await prisma.appointment.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!appt) return;
  const extra: Record<string, Date> = {};
  if (status === "waiting") extra.checkedInAt = new Date();
  if (status === "engaged") extra.engagedAt = new Date();
  if (status === "completed") extra.checkedOutAt = new Date();
  await prisma.appointment.update({ where: { id }, data: { status, ...extra } });
  refresh();
}

export async function moveAppointmentAction(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id"));
  const appt = await prisma.appointment.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!appt) return;
  const startsAt = parseClinicLocal(String(formData.get("startsAt")));
  const minutes = Number(formData.get("duration") || 15);
  if (Number.isNaN(startsAt.getTime())) return;
  const endsAt = addMinutes(startsAt, minutes);
  if (await doctorBusy(session.clinicId, appt.doctorId, startsAt, endsAt, appt.id)) {
    redirect("/desk/calendar?clash=1");
  }
  await prisma.appointment.update({
    where: { id: appt.id },
    data: { startsAt, endsAt },
  });
  refresh();
  redirect("/desk/calendar");
}

export async function addEncounterAction(formData: FormData) {
  await requireOwner();
  const patientId = String(formData.get("patientId"));
  const drugs = String(formData.get("drugs") || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [drug, dose, days] = line.split("|").map((s) => s.trim());
      return { drug, dose: dose || "", days: days || "" };
    });
  await prisma.encounter.create({
    data: {
      patientId,
      doctorId: String(formData.get("doctorId")),
      chiefComplaint: String(formData.get("chiefComplaint") || "") || null,
      notes: String(formData.get("notes") || "") || null,
      vitals: JSON.stringify({
        bp: String(formData.get("bp") || ""),
        pulse: String(formData.get("pulse") || ""),
        temp: String(formData.get("temp") || ""),
        spo2: String(formData.get("spo2") || ""),
      }),
      prescriptions: drugs.length
        ? { create: { items: JSON.stringify(drugs), advice: String(formData.get("advice") || "") || null } }
        : undefined,
      procedures: String(formData.get("procedure") || "")
        ? {
            create: {
              name: String(formData.get("procedure")),
              feePaise: rupeesToPaise(String(formData.get("procedureFee") || 0)),
              status: "completed",
            },
          }
        : undefined,
      plans: String(formData.get("planTitle") || "")
        ? {
            create: {
              title: String(formData.get("planTitle")),
              steps: String(formData.get("planSteps") || ""),
              status: "open",
            },
          }
        : undefined,
    },
  });
  refresh();
  redirect(`/desk/patients/${patientId}`);
}

type BillLine = {
  label: string;
  qty: number;
  inventoryId: string | null;
  unitPaise: number;
  amountPaise: number;
};

function readBillLines(formData: FormData): BillLine[] {
  return formData
    .getAll("label")
    .map(String)
    .map((label, i) => {
      const qty = Math.max(1, Number(formData.getAll("qty")[i] || 1));
      const rate = Number(formData.getAll("rate")[i] || 0);
      const inventoryId = String(formData.getAll("inventoryId")[i] || "");
      const unitPaise = rupeesToPaise(rate);
      return {
        label,
        qty,
        inventoryId: inventoryId || null,
        unitPaise,
        amountPaise: unitPaise * qty,
      };
    })
    .filter((line) => line.label.trim());
}

async function moveStock(clinicId: string, lines: BillLine[], direction: 1 | -1) {
  for (const line of lines) {
    if (!line.inventoryId) continue;
    const item = await prisma.inventoryItem.findFirst({
      where: { id: line.inventoryId, clinicId },
    });
    if (!item) continue;
    await prisma.inventoryItem.update({
      where: { id: item.id },
      data: {
        qty: Math.max(0, item.qty + direction * line.qty),
        ...(direction < 0 && line.unitPaise > 0 ? { costPaise: line.unitPaise } : {}),
      },
    });
  }
}

export async function addServiceFeeAction(formData: FormData) {
  const session = await requireOwner();
  const name = String(formData.get("name") || "").trim();
  const ratePaise = rupeesToPaise(String(formData.get("rate") || 0));
  if (!name) return;
  await prisma.serviceFee.create({
    data: { clinicId: session.clinicId, name, ratePaise },
  });
  refresh();
}

export async function updateServiceFeeAction(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  if (!name) return;
  const fee = await prisma.serviceFee.findFirst({ where: { id, clinicId: session.clinicId } });
  if (!fee) return;
  await prisma.serviceFee.update({
    where: { id: fee.id },
    data: { name, ratePaise: rupeesToPaise(String(formData.get("rate") || 0)) },
  });
  refresh();
}

export async function deleteServiceFeeAction(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id") || "");
  const fee = await prisma.serviceFee.findFirst({ where: { id, clinicId: session.clinicId } });
  if (!fee) return;
  await prisma.serviceFee.delete({ where: { id: fee.id } });
  refresh();
}

export async function createInvoiceAction(formData: FormData) {
  const session = await requireSession();
  const patientId = String(formData.get("patientId"));
  const lines = readBillLines(formData);
  if (!lines.length) return;
  const totalPaise = lines.reduce((s, l) => s + l.amountPaise, 0);
  const displayId = await nextInvoiceId(session.clinicId);
  const invoice = await prisma.invoice.create({
    data: {
      clinicId: session.clinicId,
      patientId,
      displayId,
      status: "unpaid",
      totalPaise,
      paidPaise: 0,
      lines: JSON.stringify(lines),
    },
  });
  await moveStock(session.clinicId, lines, -1);
  refresh();
  redirect(`/desk/billing/${invoice.id}`);
}

export async function updateInvoiceAction(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id"));
  const invoice = await prisma.invoice.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!invoice || invoice.paidPaise > 0) return;
  const lines = readBillLines(formData);
  if (!lines.length) return;
  const previous = JSON.parse(invoice.lines) as BillLine[];
  await moveStock(session.clinicId, previous, 1);
  await moveStock(session.clinicId, lines, -1);
  await prisma.invoice.update({
    where: { id: invoice.id },
    data: {
      lines: JSON.stringify(lines),
      totalPaise: lines.reduce((s, l) => s + l.amountPaise, 0),
    },
  });
  refresh();
  redirect(`/desk/billing/${invoice.id}`);
}

export async function deleteInvoiceAction(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id"));
  const invoice = await prisma.invoice.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!invoice || invoice.paidPaise > 0) return;
  const previous = JSON.parse(invoice.lines) as BillLine[];
  await moveStock(session.clinicId, previous, 1);
  await prisma.invoice.delete({ where: { id: invoice.id } });
  refresh();
  redirect("/desk/billing");
}

export async function collectPaymentAction(formData: FormData) {
  const session = await requireSession();
  const invoiceId = String(formData.get("invoiceId"));
  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, clinicId: session.clinicId },
  });
  if (!invoice) return;
  const amountPaise = rupeesToPaise(String(formData.get("amount") || 0));
  const receiptId = await nextReceiptId(session.clinicId);
  const paidPaise = invoice.paidPaise + amountPaise;
  const status = paidPaise >= invoice.totalPaise ? "paid" : "partial";
  await prisma.payment.create({
    data: {
      invoiceId,
      receiptId,
      method: String(formData.get("method") || "cash"),
      amountPaise,
      gatewayRef: String(formData.get("method")) === "gateway" ? `desk_${Date.now()}` : null,
    },
  });
  await prisma.invoice.update({
    where: { id: invoiceId },
    data: { paidPaise, status },
  });
  refresh();
}

export async function sendMessageAction(formData: FormData) {
  const session = await requireSession();
  const clinic = await prisma.clinic.findUnique({ where: { id: session.clinicId } });
  await prisma.message.create({
    data: {
      clinicId: session.clinicId,
      channel: String(formData.get("channel") || "sms"),
      kind: String(formData.get("kind") || "bulk"),
      toPhone: String(formData.get("toPhone") || "") || null,
      toEmail: String(formData.get("toEmail") || "") || null,
      body: String(formData.get("body") || ""),
      status: "sent",
    },
  });
  if (clinic && String(formData.get("channel")) === "sms") {
    await prisma.clinic.update({
      where: { id: clinic.id },
      data: { smsBalance: { decrement: 1 } },
    });
  }
  refresh();
}

export async function saveClinicAction(_prev: { saved?: boolean } | null, formData: FormData) {
  const session = await requireOwner();
  await prisma.clinic.update({
    where: { id: session.clinicId },
    data: {
      name: String(formData.get("name") || ""),
      phone: String(formData.get("phone") || ""),
      email: String(formData.get("email") || ""),
      address: String(formData.get("address") || ""),
      city: String(formData.get("city") || ""),
      gstin: String(formData.get("gstin") || ""),
      sessionOneStart: String(formData.get("sessionOneStart") || "09:00"),
      sessionOneEnd: String(formData.get("sessionOneEnd") || "14:00"),
      twoSessions: formData.get("twoSessions") === "on",
      sessionTwoStart: String(formData.get("sessionTwoStart") || "17:00"),
      sessionTwoEnd: String(formData.get("sessionTwoEnd") || "21:00"),
      patientPrefix: String(formData.get("patientPrefix") || "VD"),
      invoicePrefix: String(formData.get("invoicePrefix") || "INV"),
      receiptPrefix: String(formData.get("receiptPrefix") || "RCP"),
    },
  });
  refresh();
  return { saved: true };
}

export async function renameDoctorAction(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id"));
  const name = String(formData.get("name") || "").trim();
  if (!name) return;
  const doctor = await prisma.doctor.findFirst({ where: { id, clinicId: session.clinicId } });
  if (!doctor) return;
  await prisma.doctor.update({ where: { id }, data: { name } });
  refresh();
}

export async function addDoctorAction(formData: FormData) {
  const session = await requireOwner();
  const count = await prisma.doctor.count({ where: { clinicId: session.clinicId } });
  if (count >= 2) {
    redirect("/desk/settings?doctors=full");
  }
  await prisma.doctor.create({
    data: {
      clinicId: session.clinicId,
      name: String(formData.get("name") || ""),
      specialty: String(formData.get("specialty") || ""),
      color: String(formData.get("color") || "#1f6b4a"),
      phone: String(formData.get("phone") || "") || null,
    },
  });
  refresh();
}

export async function addInventoryAction(formData: FormData) {
  const session = await requireOwner();
  await prisma.inventoryItem.create({
    data: {
      clinicId: session.clinicId,
      name: String(formData.get("name") || ""),
      sku: String(formData.get("sku") || "") || null,
      kind: String(formData.get("kind") || "supply") === "drug" ? "drug" : "supply",
      qty: Number(formData.get("qty") || 0),
      unit: String(formData.get("unit") || "pcs"),
      reorderAt: Number(formData.get("reorderAt") || 5),
      costPaise: rupeesToPaise(String(formData.get("cost") || 0)),
    },
  });
  refresh();
}

export async function setInventoryPriceAction(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id") || "");
  const item = await prisma.inventoryItem.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!item) return;
  await prisma.inventoryItem.update({
    where: { id: item.id },
    data: { costPaise: rupeesToPaise(String(formData.get("price") || 0)) },
  });
  refresh();
}

export async function updateInventoryAction(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id") || "");
  const item = await prisma.inventoryItem.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!item) return;
  const name = String(formData.get("name") || "").trim();
  if (!name) return;
  await prisma.inventoryItem.update({
    where: { id: item.id },
    data: {
      name,
      sku: String(formData.get("sku") || "").trim() || null,
      qty: Math.max(0, Number(formData.get("qty") || 0)),
      unit: String(formData.get("unit") || item.unit),
      reorderAt: Math.max(0, Number(formData.get("reorderAt") || 0)),
      costPaise: rupeesToPaise(String(formData.get("price") || 0)),
    },
  });
  refresh();
}

export async function deleteInventoryAction(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id") || "");
  const item = await prisma.inventoryItem.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!item) return;
  await prisma.inventoryItem.delete({ where: { id: item.id } });
  refresh();
}

export async function addExpenseAction(formData: FormData) {
  const session = await requireOwner();
  await prisma.expense.create({
    data: {
      clinicId: session.clinicId,
      category: String(formData.get("category") || "Misc"),
      amountPaise: rupeesToPaise(String(formData.get("amount") || 0)),
      note: String(formData.get("note") || "") || null,
    },
  });
  refresh();
}

export async function addGroupAction(formData: FormData) {
  const session = await requireSession();
  await prisma.patientGroup.create({
    data: { clinicId: session.clinicId, name: String(formData.get("name") || "") },
  });
  refresh();
}

export async function submitFeedbackAction(formData: FormData) {
  const token = String(formData.get("token") || "");
  const patient = await prisma.patient.findUnique({ where: { shareToken: token } });
  if (!patient) return;
  await prisma.feedback.create({
    data: {
      clinicId: patient.clinicId,
      patientId: patient.id,
      rating: Number(formData.get("rating") || 5),
      comment: String(formData.get("comment") || "") || null,
    },
  });
  redirect(`/share/${token}?thanks=1`);
}

export async function bookSlotAction(formData: FormData) {
  const session = await requireSession();
  const name = String(formData.get("name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const doctorId = String(formData.get("doctorId"));
  const startsAt = parseClinicLocal(String(formData.get("startsAt")));
  const minutes = Number(formData.get("duration") || 15);
  if (!name || Number.isNaN(startsAt.getTime())) return;
  const endsAt = addMinutes(startsAt, minutes);
  if (await doctorBusy(session.clinicId, doctorId, startsAt, endsAt)) {
    redirect("/desk/calendar?clash=1");
  }

  let patientId = String(formData.get("patientId") || "");
  if (!patientId) {
    const existing = phone
      ? await prisma.patient.findFirst({
          where: { clinicId: session.clinicId, phone },
        })
      : null;
    if (existing) {
      patientId = existing.id;
    } else {
      const displayId = await nextPatientId(session.clinicId);
      const created = await prisma.patient.create({
        data: {
          clinicId: session.clinicId,
          displayId,
          name,
          phone: phone || "—",
          email: String(formData.get("email") || "") || null,
          shareToken: shareToken(),
        },
      });
      patientId = created.id;
    }
  }

  await prisma.appointment.create({
    data: {
      clinicId: session.clinicId,
      patientId,
      doctorId,
      startsAt,
      endsAt,
      status: "booked",
      source: "desk",
      notes: String(formData.get("notes") || "") || null,
    },
  });
  refresh();
  redirect(`/desk/patients/${patientId}`);
}

async function savePublicFile(file: File) {
  const ext = nodePath.extname(file.name) || ".bin";
  const storedName = `${randomBytes(8).toString("hex")}${ext}`;
  const dir = nodePath.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(nodePath.join(dir, storedName), Buffer.from(await file.arrayBuffer()));
  return storedName;
}

export async function updatePatientAction(_prev: { saved?: boolean } | null | undefined, formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id"));
  const patient = await prisma.patient.findFirst({
    where: { id, clinicId: session.clinicId },
  });
  if (!patient) return;
  const photo = formData.get("photo");
  let photoPath: string | undefined;
  if (photo instanceof File && photo.size > 0) {
    photoPath = `/uploads/${await savePublicFile(photo)}`;
  }
  const phone = tenDigitPhone(String(formData.get("phone") || ""));
  if (!phone) return;
  const clinical = session.role !== "RECEPTION";
  await prisma.patient.update({
    where: { id: patient.id },
    data: {
      name: String(formData.get("name") || "").trim(),
      phone,
      secondaryPhone: String(formData.get("secondaryPhone") || "") || null,
      email: String(formData.get("email") || "") || null,
      gender: String(formData.get("gender") || "") || null,
      dob: String(formData.get("dob") || "") || null,
      aadhaarLast4: String(formData.get("aadhaarLast4") || "") || null,
      bloodGroup: String(formData.get("bloodGroup") || "") || null,
      anniversary: String(formData.get("anniversary") || "") || null,
      referredBy: String(formData.get("referredBy") || "") || null,
      familyRelation: String(formData.get("familyRelation") || "") || null,
      language: String(formData.get("language") || "") || null,
      address: String(formData.get("address") || "") || null,
      allergies: String(formData.get("allergies") || "") || null,
      ...(clinical
        ? {
            conditions: JSON.stringify(formData.getAll("conditions").map(String)),
            otherHistory: String(formData.get("otherHistory") || "") || null,
          }
        : {}),
      ...(photoPath ? { photoPath } : {}),
    },
  });
  refresh();
  return { saved: true };
}

export async function saveVitalsAction(formData: FormData) {
  const session = await requireSession();
  const patientId = String(formData.get("patientId"));
  const patient = await prisma.patient.findFirst({
    where: { id: patientId, clinicId: session.clinicId },
  });
  if (!patient) return;
  await prisma.encounter.create({
    data: {
      patientId,
      doctorId: String(formData.get("doctorId")),
      chiefComplaint: "Vitals",
      vitals: JSON.stringify({
        bp: String(formData.get("bp") || ""),
        pulse: String(formData.get("pulse") || ""),
        temp: String(formData.get("temp") || ""),
        spo2: String(formData.get("spo2") || ""),
        weight: String(formData.get("weight") || ""),
      }),
    },
  });
  refresh();
  redirect(`/desk/patients/${patientId}/vitals`);
}

export async function addProcedureAction(formData: FormData) {
  await requireOwner();
  const patientId = String(formData.get("patientId"));
  await prisma.encounter.create({
    data: {
      patientId,
      doctorId: String(formData.get("doctorId")),
      chiefComplaint: String(formData.get("name") || "Procedure"),
      procedures: {
        create: {
          name: String(formData.get("name") || ""),
          feePaise: rupeesToPaise(String(formData.get("fee") || 0)),
          status: "completed",
        },
      },
    },
  });
  refresh();
  redirect(`/desk/patients/${patientId}/procedures`);
}

export async function addPlanAction(formData: FormData) {
  await requireOwner();
  const patientId = String(formData.get("patientId"));
  await prisma.encounter.create({
    data: {
      patientId,
      doctorId: String(formData.get("doctorId")),
      chiefComplaint: String(formData.get("title") || "Plan"),
      plans: {
        create: {
          title: String(formData.get("title") || ""),
          steps: String(formData.get("steps") || ""),
          status: "open",
        },
      },
    },
  });
  refresh();
  redirect(`/desk/patients/${patientId}/plans`);
}

export async function saveClinicalNoteAction(formData: FormData) {
  await requireOwner();
  const patientId = String(formData.get("patientId"));
  await prisma.encounter.create({
    data: {
      patientId,
      doctorId: String(formData.get("doctorId")),
      chiefComplaint: String(formData.get("chiefComplaint") || "") || null,
      observations: String(formData.get("observations") || "") || null,
      investigations: String(formData.get("investigations") || "") || null,
      diagnoses: String(formData.get("diagnoses") || "") || null,
      notes: String(formData.get("notes") || "") || null,
      followUpOn: String(formData.get("followUpOn") || "") || null,
    },
  });
  refresh();
  redirect(`/desk/patients/${patientId}/notes`);
}

function prescriptionItems(formData: FormData) {
  return formData
    .getAll("drug")
    .map(String)
    .map((drug, i) => ({
      drug,
      strength: String(formData.getAll("strength")[i] || ""),
      unit: String(formData.getAll("unit")[i] || "mg"),
      duration: String(formData.getAll("duration")[i] || ""),
      durationUnit: String(formData.getAll("durationUnit")[i] || "day"),
      morning: String(formData.getAll("morning")[i] || "0"),
      noon: String(formData.getAll("noon")[i] || "0"),
      night: String(formData.getAll("night")[i] || "0"),
      food: String(formData.getAll("food")[i] || ""),
      instruction: String(formData.getAll("instruction")[i] || ""),
    }))
    .filter((row) => row.drug.trim());
}

export async function savePrescriptionAction(formData: FormData) {
  const session = await requireOwner();
  const patientId = String(formData.get("patientId"));
  const patient = await prisma.patient.findFirst({
    where: { id: patientId, clinicId: session.clinicId },
  });
  if (!patient) return;
  const items = prescriptionItems(formData);
  const advice = String(formData.get("advice") || "") || null;
  const doctorId = String(formData.get("doctorId") || "");
  const prescriptionId = String(formData.get("prescriptionId") || "");
  if (prescriptionId) {
    const existing = await prisma.prescription.findFirst({
      where: { id: prescriptionId, encounter: { patientId } },
    });
    if (!existing) return;
    await prisma.prescription.update({
      where: { id: existing.id },
      data: { items: JSON.stringify(items), advice },
    });
    if (doctorId) {
      await prisma.encounter.update({
        where: { id: existing.encounterId },
        data: { doctorId },
      });
    }
    refresh();
    redirect(`/desk/patients/${patientId}/rx/${existing.id}`);
  }
  const encounter = await prisma.encounter.create({
    data: {
      patientId,
      doctorId: String(formData.get("doctorId")),
      chiefComplaint: "Prescription",
      prescriptions: {
        create: {
          items: JSON.stringify(items),
          advice,
        },
      },
    },
    include: { prescriptions: true },
  });
  refresh();
  const rx = encounter.prescriptions[0];
  redirect(`/desk/patients/${patientId}/rx/${rx.id}`);
}

export async function deletePrescriptionAction(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id"));
  const patientId = String(formData.get("patientId"));
  const rx = await prisma.prescription.findFirst({
    where: { id, encounter: { patientId, patient: { clinicId: session.clinicId } } },
    include: {
      encounter: { include: { prescriptions: true, procedures: true, plans: true } },
    },
  });
  if (!rx) return;
  const encounter = rx.encounter;
  await prisma.prescription.delete({ where: { id: rx.id } });
  if (
    encounter.prescriptions.length === 1 &&
    encounter.procedures.length === 0 &&
    encounter.plans.length === 0 &&
    encounter.chiefComplaint === "Prescription" &&
    !encounter.vitals &&
    !encounter.notes &&
    !encounter.observations
  ) {
    await prisma.encounter.delete({ where: { id: encounter.id } });
  }
  refresh();
  redirect(`/desk/patients/${patientId}/rx`);
}

export async function uploadDocumentAction(formData: FormData) {
  const session = await requireOwner();
  const patientId = String(formData.get("patientId"));
  const patient = await prisma.patient.findFirst({
    where: { id: patientId, clinicId: session.clinicId },
  });
  if (!patient) return;
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return;
  const storedName = await savePublicFile(file);
  await prisma.patientDocument.create({
    data: {
      patientId,
      label: String(formData.get("label") || "Scan"),
      originalName: file.name,
      storedName,
      mime: file.type || "application/octet-stream",
      size: file.size,
    },
  });
  refresh();
  redirect(`/desk/patients/${patientId}/files`);
}

export async function choosePlanAction(formData: FormData) {
  const session = await requireOwner();
  await prisma.clinic.update({
    where: { id: session.clinicId },
    data: { plan: String(formData.get("plan") || "solo") },
  });
  refresh();
}

export async function addReceptionistAction(
  _prev: { error?: string; saved?: boolean } | null | undefined,
  formData: FormData,
) {
  const session = await requireOwner();
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") || "");
  if (name.length < 2) return { error: "Enter the receptionist name." };
  if (!email.includes("@")) return { error: "Enter a valid email." };
  if (password.length < 8) return { error: "Password needs at least 8 characters." };
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "An account already exists for that email." };
  await prisma.user.create({
    data: {
      clinicId: session.clinicId,
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      authProvider: "password",
      role: "RECEPTION",
      active: true,
    },
  });
  refresh();
  return { saved: true };
}

export async function resetReceptionistPasswordAction(
  _prev: { error?: string; saved?: boolean } | null | undefined,
  formData: FormData,
) {
  const session = await requireOwner();
  const id = String(formData.get("id") || "");
  const password = String(formData.get("password") || "");
  if (password.length < 8) return { error: "Password needs at least 8 characters." };
  const user = await prisma.user.findFirst({
    where: { id, clinicId: session.clinicId, role: "RECEPTION" },
  });
  if (!user) return { error: "Receptionist not found." };
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(password, 10),
      authProvider: user.googleId ? user.authProvider : "password",
    },
  });
  refresh();
  return { saved: true };
}

export async function setReceptionistActiveAction(formData: FormData) {
  const session = await requireOwner();
  const id = String(formData.get("id") || "");
  const active = String(formData.get("active") || "") === "1";
  const user = await prisma.user.findFirst({
    where: { id, clinicId: session.clinicId, role: "RECEPTION" },
  });
  if (!user) return;
  await prisma.user.update({
    where: { id: user.id },
    data: { active },
  });
  refresh();
}

const ACCESS_PIN = "1234";

export async function saveClinicAccessAction(
  _prev: { error?: string; saved?: boolean } | null | undefined,
  formData: FormData,
) {
  const session = await readSession();
  if (!session || !isAdminEmail(session.email)) return { error: "Not allowed." };
  if (String(formData.get("pin") || "") !== ACCESS_PIN) return { error: "PIN did not match." };

  const clinics = await prisma.clinic.findMany({ select: { id: true } });
  const updates: { id: string; status: string; accessUntil: Date | null }[] = [];
  for (const clinic of clinics) {
    const span = String(formData.get(`span-${clinic.id}`) || "keep");
    if (span === "keep") continue;
    if (span === "stop") {
      updates.push({ id: clinic.id, status: "pending", accessUntil: null });
      continue;
    }
    const days = span === "custom" ? Number(formData.get(`days-${clinic.id}`)) : Number(span);
    if (!Number.isInteger(days) || days < 1 || days > 3650) {
      return { error: "Enter the number of days for a custom span." };
    }
    updates.push({ id: clinic.id, status: "active", accessUntil: addDays(new Date(), days) });
  }

  for (const update of updates) {
    await prisma.clinic.update({
      where: { id: update.id },
      data: { status: update.status, accessUntil: update.accessUntil },
    });
  }
  refresh();
  return { saved: true };
}
