import { InventoryBoard } from "@/components/InventoryBoard";
import { paiseToInr } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

export default async function OfficePage() {
  const session = await readSession();
  if (!session) return null;
  const [items, expenses] = await Promise.all([
    prisma.inventoryItem.findMany({
      where: { clinicId: session.clinicId },
      orderBy: { name: "asc" },
    }),
    prisma.expense.findMany({
      where: { clinicId: session.clinicId },
      orderBy: { spentOn: "desc" },
    }),
  ]);
  const drugs = items.filter((item) => item.kind === "drug");
  const supplies = items.filter((item) => item.kind !== "drug");
  const spend = expenses.reduce((sum, expense) => sum + expense.amountPaise, 0);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Inventory</h1>
          <p className="sub">
            Drugs here appear on the prescription dropdown. Supplies stay in the cupboard. Spend{" "}
            {paiseToInr(spend)}.
          </p>
        </div>
      </div>
      <InventoryBoard
        drugs={drugs}
        supplies={supplies}
        expenses={expenses.map((expense) => ({
          id: expense.id,
          category: expense.category,
          amountPaise: expense.amountPaise,
          note: expense.note,
        }))}
      />
    </>
  );
}
