import { addExpenseAction, addInventoryAction, setInventoryPriceAction } from "@/lib/actions";
import { paiseToInr } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

function StockTable({
  items,
}: {
  items: {
    id: string;
    name: string;
    sku: string | null;
    qty: number;
    unit: string;
    reorderAt: number;
    costPaise: number;
  }[];
}) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Item</th>
          <th>Qty</th>
          <th>Sale ₹</th>
          <th>Reorder</th>
        </tr>
      </thead>
      <tbody>
        {items.map((it) => (
          <tr key={it.id}>
            <td>
              {it.name}
              <div className="muted">{it.sku}</div>
            </td>
            <td>
              {it.qty} {it.unit}
            </td>
            <td>
              <form action={setInventoryPriceAction} style={{ display: "flex", gap: 6 }}>
                <input type="hidden" name="id" value={it.id} />
                <input
                  name="price"
                  type="number"
                  min={0}
                  defaultValue={Math.round(it.costPaise / 100)}
                  aria-label={`${it.name} sale price`}
                  style={{ width: 80 }}
                />
                <button className="btn btn-ghost" type="submit" style={{ padding: "4px 10px" }}>
                  Save
                </button>
              </form>
            </td>
            <td>
              {it.qty <= it.reorderAt ? <span className="chip warn">Low</span> : <span className="chip">OK</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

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
  const drugs = items.filter((i) => i.kind === "drug");
  const supplies = items.filter((i) => i.kind !== "drug");
  const spend = expenses.reduce((s, e) => s + e.amountPaise, 0);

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
      <div className="grid-2">
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Drugs</h2>
          <form action={addInventoryAction}>
            <input type="hidden" name="kind" value="drug" />
            <div className="form-grid two">
              <div>
                <label>Medicine name</label>
                <input name="name" placeholder="Paracetamol 500" required />
              </div>
              <div>
                <label>SKU</label>
                <input name="sku" />
              </div>
              <div>
                <label>Qty</label>
                <input name="qty" type="number" defaultValue={50} />
              </div>
              <div>
                <label>Unit</label>
                <select name="unit" defaultValue="tab">
                  <option value="tab">tab</option>
                  <option value="ml">ml</option>
                  <option value="cap">cap</option>
                  <option value="sachet">sachet</option>
                </select>
              </div>
              <div>
                <label>Reorder at</label>
                <input name="reorderAt" type="number" defaultValue={10} />
              </div>
              <div>
                <label>Sale price ₹</label>
                <input name="cost" type="number" min={0} placeholder="per unit" />
              </div>
            </div>
            <button className="btn btn-solid" style={{ marginTop: 10 }} type="submit">
              Add drug
            </button>
          </form>
          {drugs.length === 0 ? (
            <p className="muted">No medicines yet. Add one above — it shows on Rx immediately.</p>
          ) : (
            <div style={{ marginTop: 16 }}>
              <StockTable items={drugs} />
            </div>
          )}
        </section>
        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <section className="panel">
            <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Supplies</h2>
            <StockTable items={supplies} />
            <form action={addInventoryAction} style={{ marginTop: 16 }}>
              <input type="hidden" name="kind" value="supply" />
              <div className="form-grid two">
                <div>
                  <label>Name</label>
                  <input name="name" required />
                </div>
                <div>
                  <label>Qty</label>
                  <input name="qty" type="number" defaultValue={10} />
                </div>
                <div>
                  <label>Sale price ₹</label>
                  <input name="cost" type="number" min={0} placeholder="per unit" />
                </div>
              </div>
              <button className="btn btn-ghost" style={{ marginTop: 10 }} type="submit">
                Add supply
              </button>
            </form>
          </section>
          <section className="panel">
            <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Expenses</h2>
            {expenses.map((e) => (
              <p key={e.id}>
                {e.category} · {paiseToInr(e.amountPaise)}
                <span className="muted"> — {e.note}</span>
              </p>
            ))}
            <form action={addExpenseAction}>
              <label>Category</label>
              <input name="category" placeholder="Rent, lab, salary" required />
              <label>Amount ₹</label>
              <input name="amount" type="number" required />
              <label>Note</label>
              <input name="note" />
              <button className="btn btn-solid" style={{ marginTop: 12 }} type="submit">
                Log expense
              </button>
            </form>
          </section>
        </div>
      </div>
    </>
  );
}
