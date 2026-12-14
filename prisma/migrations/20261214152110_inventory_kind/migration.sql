-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_InventoryItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clinicId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sku" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'supply',
    "qty" INTEGER NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'pcs',
    "reorderAt" INTEGER NOT NULL DEFAULT 5,
    "costPaise" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "InventoryItem_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "Clinic" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_InventoryItem" ("clinicId", "costPaise", "id", "name", "qty", "reorderAt", "sku", "unit") SELECT "clinicId", "costPaise", "id", "name", "qty", "reorderAt", "sku", "unit" FROM "InventoryItem";
DROP TABLE "InventoryItem";
ALTER TABLE "new_InventoryItem" RENAME TO "InventoryItem";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
