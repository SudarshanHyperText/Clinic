-- AlterTable
ALTER TABLE "Encounter" ADD COLUMN "diagnoses" TEXT;
ALTER TABLE "Encounter" ADD COLUMN "followUpOn" TEXT;
ALTER TABLE "Encounter" ADD COLUMN "investigations" TEXT;
ALTER TABLE "Encounter" ADD COLUMN "observations" TEXT;

-- AlterTable
ALTER TABLE "Patient" ADD COLUMN "anniversary" TEXT;
ALTER TABLE "Patient" ADD COLUMN "conditions" TEXT;
ALTER TABLE "Patient" ADD COLUMN "familyRelation" TEXT;
ALTER TABLE "Patient" ADD COLUMN "language" TEXT;
ALTER TABLE "Patient" ADD COLUMN "otherHistory" TEXT;
ALTER TABLE "Patient" ADD COLUMN "referredBy" TEXT;
ALTER TABLE "Patient" ADD COLUMN "secondaryPhone" TEXT;

-- CreateTable
CREATE TABLE "PatientDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "patientId" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT 'Scan',
    "originalName" TEXT NOT NULL,
    "storedName" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PatientDocument_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
