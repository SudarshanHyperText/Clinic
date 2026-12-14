-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Clinic" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "legalName" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "city" TEXT,
    "gstin" TEXT,
    "sessionOneStart" TEXT NOT NULL DEFAULT '09:00',
    "sessionOneEnd" TEXT NOT NULL DEFAULT '14:00',
    "twoSessions" BOOLEAN NOT NULL DEFAULT true,
    "sessionTwoStart" TEXT NOT NULL DEFAULT '17:00',
    "sessionTwoEnd" TEXT NOT NULL DEFAULT '21:00',
    "patientPrefix" TEXT NOT NULL DEFAULT 'V',
    "invoicePrefix" TEXT NOT NULL DEFAULT 'INV',
    "receiptPrefix" TEXT NOT NULL DEFAULT 'RCP',
    "nextPatientSeq" INTEGER NOT NULL DEFAULT 1,
    "nextInvoiceSeq" INTEGER NOT NULL DEFAULT 1001,
    "nextReceiptSeq" INTEGER NOT NULL DEFAULT 1001,
    "smsBalance" INTEGER NOT NULL DEFAULT 3000,
    "plan" TEXT NOT NULL DEFAULT 'clinic',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Clinic" ("address", "city", "createdAt", "email", "gstin", "id", "invoicePrefix", "legalName", "name", "nextInvoiceSeq", "nextPatientSeq", "nextReceiptSeq", "patientPrefix", "phone", "plan", "receiptPrefix", "sessionOneEnd", "sessionOneStart", "sessionTwoEnd", "sessionTwoStart", "smsBalance", "twoSessions") SELECT "address", "city", "createdAt", "email", "gstin", "id", "invoicePrefix", "legalName", "name", "nextInvoiceSeq", "nextPatientSeq", "nextReceiptSeq", "patientPrefix", "phone", "plan", "receiptPrefix", "sessionOneEnd", "sessionOneStart", "sessionTwoEnd", "sessionTwoStart", "smsBalance", "twoSessions" FROM "Clinic";
DROP TABLE "Clinic";
ALTER TABLE "new_Clinic" RENAME TO "Clinic";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
