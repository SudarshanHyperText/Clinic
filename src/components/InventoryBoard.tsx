"use client";

import { useState } from "react";
import { addExpenseAction, addInventoryAction, deleteInventoryAction, updateInventoryAction } from "@/lib/actions";
import { paiseToInr } from "@/lib/money";

export type StockItem = {
  id: string;
  name: string;
  sku: string | null;
  qty: number;
  unit: string;
  reorderAt: number;
  costPaise: number;
};

type ExpenseRow = {
  id: string;
  category: string;
  amountPaise: number;
  note: string | null;
};

const UNITS = ["tab", "cap", "ml", "sachet", "pcs", "strip", "bottle"];

export function InventoryBoard({
  drugs,
  supplies,
  expenses,
}: {
  drugs: StockItem[];
  supplies: StockItem[];
  expenses: ExpenseRow[];
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const matches = (item: StockItem) =>
    !needle ||
    item.name.toLowerCase().includes(needle) ||
    (item.sku || "").toLowerCase().includes(needle);

  return (
    <>
    <label className="stock-search">
      Search inventory
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Medicine, supply, or SKU"
      />
    </label>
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
        <StockTable
          items={drugs.filter(matches)}
          empty={needle ? "No medicine matches." : "No medicines yet. Add one above — it shows on Rx immediately."}
          showSku
        />
      </section>
      <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Supplies</h2>
          <form action={addInventoryAction}>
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
          <StockTable
            items={supplies.filter(matches)}
            empty={needle ? "No supply matches." : "No supplies yet."}
          />
        </section>
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Expenses</h2>
          {expenses.map((expense) => (
            <p key={expense.id}>
              {expense.category} · {paiseToInr(expense.amountPaise)}
              <span className="muted"> — {expense.note}</span>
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

function StockTable({
  items,
  empty,
  showSku,
}: {
  items: StockItem[];
  empty: string;
  showSku?: boolean;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  if (items.length === 0) return <p className="muted">{empty}</p>;

  return (
    <table className="table">
      <thead>
        <tr>
          <th>Item</th>
          <th>Qty</th>
          <th>Sale ₹</th>
          <th>Reorder</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {items.map((item) =>
          editing === item.id ? (
            <tr key={item.id}>
              <td colSpan={5}>
                <form action={updateInventoryAction} className="stock-edit">
                  <input type="hidden" name="id" value={item.id} />
                  <input name="name" defaultValue={item.name} required aria-label="Name" />
                  {showSku ? (
                    <input name="sku" defaultValue={item.sku || ""} aria-label="SKU" placeholder="SKU" />
                  ) : (
                    <input type="hidden" name="sku" value={item.sku || ""} />
                  )}
                  <input name="qty" type="number" min={0} defaultValue={item.qty} aria-label="Qty" />
                  <select name="unit" defaultValue={item.unit} aria-label="Unit">
                    {(UNITS.includes(item.unit) ? UNITS : [item.unit, ...UNITS]).map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                  <input name="reorderAt" type="number" min={0} defaultValue={item.reorderAt} aria-label="Reorder at" />
                  <input
                    name="price"
                    type="number"
                    min={0}
                    defaultValue={Math.round(item.costPaise / 100)}
                    aria-label="Sale price"
                  />
                  <button className="btn btn-solid" type="submit">
                    Save
                  </button>
                  <button className="btn btn-ghost" type="button" onClick={() => setEditing(null)}>
                    Cancel
                  </button>
                </form>
              </td>
            </tr>
          ) : (
            <tr key={item.id}>
              <td>
                {item.name}
                {item.sku ? <div className="muted">{item.sku}</div> : null}
              </td>
              <td>
                {item.qty} {item.unit}
              </td>
              <td>{Math.round(item.costPaise / 100)}</td>
              <td>
                {item.qty <= item.reorderAt ? <span className="chip warn">Low</span> : <span className="chip">OK</span>}
              </td>
              <td>
                <div className="bill-action-row">
                  <button className="btn btn-ghost" type="button" onClick={() => setEditing(item.id)}>
                    Edit
                  </button>
                  <form
                    action={deleteInventoryAction}
                    onSubmit={(event) => {
                      if (!confirm(`Delete ${item.name}?`)) event.preventDefault();
                    }}
                  >
                    <input type="hidden" name="id" value={item.id} />
                    <button className="btn btn-ghost" type="submit">
                      Delete
                    </button>
                  </form>
                </div>
              </td>
            </tr>
          ),
        )}
      </tbody>
    </table>
  );
}
