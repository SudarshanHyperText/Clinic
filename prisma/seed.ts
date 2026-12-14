import { PrismaClient } from "../src/generated/db";
import bcrypt from "bcryptjs";
import { addMinutes, setHours, setMinutes, startOfDay } from "date-fns";
import { randomBytes } from "crypto";

const prisma = new PrismaClient();

function token() {
  return randomBytes(12).toString("hex");
}

async function main() {
  await prisma.payment.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.procedure.deleteMany();
  await prisma.treatmentPlan.deleteMany();
  await prisma.encounter.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.message.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.patientGroup.deleteMany();
  await prisma.user.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.clinic.deleteMany();

  const clinic = await prisma.clinic.create({
    data: {
      name: "Green Canopy Family Clinic",
      legalName: "Green Canopy Healthcare LLP",
      phone: "+91 98765 44001",
      email: "desk@greencanopy.example",
      address: "12, Lake View Road, Banjara Hills",
      city: "Hyderabad",
      gstin: "36AABCU9603R1ZX",
      plan: "clinic",
      smsBalance: 2840,
    },
  });

  const passwordHash = await bcrypt.hash("clinic123", 10);
  await prisma.user.createMany({
    data: [
      {
        clinicId: clinic.id,
        name: "Dr. Meera Iyer",
        email: "owner@vaidyadesk.local",
        passwordHash,
        role: "OWNER",
      },
      {
        clinicId: clinic.id,
        name: "Anita Rao",
        email: "desk@vaidyadesk.local",
        passwordHash,
        role: "RECEPTION",
      },
    ],
  });

  const [gp, ped, dent] = await Promise.all([
    prisma.doctor.create({
      data: {
        clinicId: clinic.id,
        name: "Dr. Meera Iyer",
        specialty: "Family medicine",
        color: "#1f6b4a",
        phone: "+91 98765 44001",
        email: "meera@greencanopy.example",
      },
    }),
    prisma.doctor.create({
      data: {
        clinicId: clinic.id,
        name: "Dr. Kabir Sen",
        specialty: "Paediatrics",
        color: "#c45c26",
        phone: "+91 98765 44002",
      },
    }),
    prisma.doctor.create({
      data: {
        clinicId: clinic.id,
        name: "Dr. Laila Khan",
        specialty: "Dental",
        color: "#3d5a80",
        phone: "+91 98765 44003",
      },
    }),
  ]);

  const groups = await Promise.all(
    ["Family retainer", "Corporate OPD", "Paediatric panel"].map((name) =>
      prisma.patientGroup.create({ data: { clinicId: clinic.id, name } }),
    ),
  );

  const patientSeed = [
    ["Ravi Menon", "9876501101", "M", "1988-04-12", "B+", groups[0].id, "Dust"],
    ["Sana Qureshi", "9876501102", "F", "1992-11-03", "O+", groups[1].id, "None"],
    ["Arjun Patel", "9876501103", "M", "2016-07-21", "A+", groups[2].id, "Peanuts"],
    ["Nalini Rao", "9876501104", "F", "1975-01-19", "AB+", groups[0].id, "Penicillin"],
    ["Vikram Shah", "9876501105", "M", "1984-09-08", "O-", groups[1].id, "None"],
    ["Ishita Bose", "9876501106", "F", "1999-02-14", "B-", null, "Latex"],
  ] as const;

  const patients = [];
  let seq = 1;
  for (const [name, phone, gender, dob, blood, groupId, allergies] of patientSeed) {
    const p = await prisma.patient.create({
      data: {
        clinicId: clinic.id,
        displayId: `V-${seq++}`,
        name,
        phone,
        gender,
        dob,
        bloodGroup: blood,
        allergies,
        medicalHistory: "No known chronic illness on file.",
        groupId: groupId || undefined,
        shareToken: token(),
        aadhaarLast4: String(1000 + seq),
      },
    });
    patients.push(p);
  }
  await prisma.clinic.update({
    where: { id: clinic.id },
    data: { nextPatientSeq: seq },
  });

  const today = startOfDay(new Date());
  const slot = (h: number, m: number) =>
    setMinutes(setHours(today, h), m);

  const appts = [
    { patient: patients[0], doctor: gp, start: slot(9, 30), status: "completed" },
    { patient: patients[1], doctor: gp, start: slot(10, 15), status: "engaged" },
    { patient: patients[3], doctor: gp, start: slot(11, 0), status: "waiting" },
    { patient: patients[2], doctor: ped, start: slot(10, 0), status: "waiting" },
    { patient: patients[5], doctor: ped, start: slot(11, 30), status: "booked" },
    { patient: patients[4], doctor: dent, start: slot(16, 0), status: "confirmed" },
    { patient: patients[0], doctor: dent, start: slot(17, 30), status: "booked" },
  ];

  for (const a of appts) {
    await prisma.appointment.create({
      data: {
        clinicId: clinic.id,
        patientId: a.patient.id,
        doctorId: a.doctor.id,
        startsAt: a.start,
        endsAt: addMinutes(a.start, 20),
        status: a.status,
        source: a.status === "waiting" ? "walkin" : "desk",
        checkedInAt: ["waiting", "engaged", "completed"].includes(a.status)
          ? a.start
          : undefined,
        engagedAt: ["engaged", "completed"].includes(a.status) ? a.start : undefined,
        checkedOutAt: a.status === "completed" ? addMinutes(a.start, 22) : undefined,
      },
    });
  }

  const encounter = await prisma.encounter.create({
    data: {
      patientId: patients[0].id,
      doctorId: gp.id,
      chiefComplaint: "Seasonal cough, 4 days",
      notes:
        "Chest clear. Advised steam inhalation, hydration. Review if fever persists.",
      vitals: JSON.stringify({ bp: "122/78", pulse: "76", temp: "98.4 F", spo2: "98%" }),
      prescriptions: {
        create: {
          items: JSON.stringify([
            { drug: "Levocetirizine 5mg", dose: "1-0-0", days: 5 },
            { drug: "Ambroxol syrup", dose: "10ml TDS", days: 5 },
          ]),
          advice: "Warm fluids. Avoid cold drinks.",
        },
      },
      procedures: {
        create: { name: "Nebulisation", feePaise: 40000, status: "completed" },
      },
      plans: {
        create: {
          title: "Allergy review",
          steps: "IgE if recurrent; follow-up in 10 days",
          status: "open",
        },
      },
    },
  });

  const invoice = await prisma.invoice.create({
    data: {
      clinicId: clinic.id,
      patientId: patients[0].id,
      displayId: "INV-1001",
      status: "paid",
      totalPaise: 120000,
      paidPaise: 120000,
      lines: JSON.stringify([
        { label: "Consultation — family medicine", amountPaise: 80000 },
        { label: "Nebulisation", amountPaise: 40000 },
      ]),
      payments: {
        create: {
          receiptId: "RCP-1001",
          method: "upi",
          amountPaise: 120000,
        },
      },
    },
  });
  void encounter;
  void invoice;

  await prisma.clinic.update({
    where: { id: clinic.id },
    data: { nextInvoiceSeq: 1002, nextReceiptSeq: 1002 },
  });

  await prisma.invoice.create({
    data: {
      clinicId: clinic.id,
      patientId: patients[3].id,
      displayId: "INV-1002",
      status: "unpaid",
      totalPaise: 150000,
      paidPaise: 0,
      lines: JSON.stringify([
        { label: "Consultation", amountPaise: 80000 },
        { label: "Labs — CBC", amountPaise: 70000 },
      ]),
    },
  });
  await prisma.clinic.update({
    where: { id: clinic.id },
    data: { nextInvoiceSeq: 1003 },
  });

  await prisma.message.createMany({
    data: [
      {
        clinicId: clinic.id,
        channel: "sms",
        kind: "confirm",
        toPhone: patients[1].phone,
        body: "Green Canopy: your visit with Dr. Meera is today at 10:15. Reply 1 to confirm.",
        status: "sent",
      },
      {
        clinicId: clinic.id,
        channel: "sms",
        kind: "reminder",
        toPhone: patients[4].phone,
        body: "Reminder: dental review this evening at 4:00 pm.",
        status: "queued",
      },
    ],
  });

  await prisma.feedback.create({
    data: {
      clinicId: clinic.id,
      patientId: patients[0].id,
      rating: 5,
      comment: "Desk was quick, doctor explained the plan clearly.",
    },
  });

  await prisma.inventoryItem.createMany({
    data: [
      { clinicId: clinic.id, name: "Surgical gloves M", sku: "GLV-M", kind: "supply", qty: 86, reorderAt: 20, costPaise: 800 },
      { clinicId: clinic.id, name: "Nebuliser mask", sku: "NEB-01", kind: "supply", qty: 4, reorderAt: 6, costPaise: 3500 },
      { clinicId: clinic.id, name: "Paracetamol 500", sku: "PCM-500", kind: "drug", qty: 240, unit: "tab", reorderAt: 50, costPaise: 120 },
      { clinicId: clinic.id, name: "Amoxicillin 500", sku: "AMX-500", kind: "drug", qty: 80, unit: "cap", reorderAt: 20, costPaise: 450 },
      { clinicId: clinic.id, name: "Cetirizine 10", sku: "CTZ-10", kind: "drug", qty: 120, unit: "tab", reorderAt: 20, costPaise: 80 },
    ],
  });

  await prisma.expense.createMany({
    data: [
      { clinicId: clinic.id, category: "Rent", amountPaise: 4500000, note: "December clinic rent" },
      { clinicId: clinic.id, category: "Utilities", amountPaise: 620000, note: "Power + water" },
    ],
  });

  console.log("Seeded Green Canopy Family Clinic");
  console.log("Login:  owner@vaidyadesk.local  /  clinic123");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
