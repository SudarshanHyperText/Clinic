-- CreateTable
CREATE TABLE "ServiceFee" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clinicId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ratePaise" INTEGER NOT NULL,
    CONSTRAINT "ServiceFee_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "Clinic" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ServiceFee_clinicId_idx" ON "ServiceFee"("clinicId");
