"use client";

import { useState } from "react";
import {
  addExpenseAction,
  addInventoryAction,
  addServiceFeeAction,
  deleteInventoryAction,
  deleteServiceFeeAction,
  updateInventoryAction,
  updateServiceFeeAction,
} from "@/lib/actions";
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

type ServiceRow = {
  id: string;
  name: string;
  ratePaise: number;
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
  services,
  expenses,
}: {
  drugs: StockItem[];
  supplies: StockItem[];
  services: ServiceRow[];
  expenses: ExpenseRow[];
}) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"drugs" | "supplies" | "service" | "expenses">("drugs");
  const needle = query.trim().toLowerCase();
  const matches = (item: StockItem) =>
    !needle ||
    item.name.toLowerCase().includes(needle) ||
    (item.sku || "").toLowerCase().includes(needle);
  const shownServices = services.filter(
    (service) => !needle || service.name.toLowerCase().includes(needle),
  );
  const shownExpenses = expenses.filter(
    (expense) =>
      !needle ||
      expense.category.toLowerCase().includes(needle) ||
      (expense.note || "").toLowerCase().includes(needle),
  );

  return (
    <>
    <div className="inv-tabs" role="tablist">
      <button type="button" className={tab === "drugs" ? "on" : ""} onClick={() => setTab("drugs")}>
        Drugs
      </button>
      <button type="button" className={tab === "supplies" ? "on" : ""} onClick={() => setTab("supplies")}>
        Supplies
      </button>
      <button type="button" className={tab === "service" ? "on" : ""} onClick={() => setTab("service")}>
        Service
      </button>
      <button type="button" className={tab === "expenses" ? "on" : ""} onClick={() => setTab("expenses")}>
        Expenses
      </button>
    </div>
    <label className="stock-search">
      Search inventory
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Medicine, supply, or SKU"
      />
    </label>
    {tab === "drugs" ? (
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
        <div className="stock-scroll">
        <StockTable
          items={drugs.filter(matches)}
          empty={needle ? "No medicine matches." : "No medicines yet. Add one above — it shows on Rx immediately."}
          showSku
        />
        </div>
      </section>
    ) : null}
    {tab === "supplies" ? (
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
          <div className="stock-scroll">
          <StockTable
            items={supplies.filter(matches)}
            empty={needle ? "No supply matches." : "No supplies yet."}
          />
          </div>
        </section>
    ) : null}
    {tab === "service" ? <ServiceCatalog services={shownServices} /> : null}
    {tab === "expenses" ? (
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Expenses</h2>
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
          <div className="stock-scroll">
          {shownExpenses.length === 0 ? <p className="muted">No expenses yet.</p> : null}
          {shownExpenses.map((expense) => (
            <p key={expense.id}>
              {expense.category} · {paiseToInr(expense.amountPaise)}
              <span className="muted"> — {expense.note}</span>
            </p>
          ))}
          </div>
        </section>
    ) : null}
    </>
  );
}

function ServiceCatalog({ services }: { services: ServiceRow[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <section className="panel">
      <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Service</h2>
      <form action={addServiceFeeAction}>
        <div className="form-grid two">
          <div>
            <label>Service name</label>
            <input name="name" placeholder="Consultation, bed, nursing" required />
          </div>
          <div>
            <label>₹</label>
            <input name="rate" type="number" min={0} required />
          </div>
        </div>
        <button className="btn btn-solid" style={{ marginTop: 10 }} type="submit">
          Add service
        </button>
      </form>
      <div className="stock-scroll">
        {services.length === 0 ? <p className="muted">No services yet.</p> : null}
        {services.map((service) =>
          editing === service.id ? (
            <form
              key={service.id}
              className="stock-edit"
              action={async (formData) => {
                await updateServiceFeeAction(formData);
                setEditing(null);
              }}
            >
              <input type="hidden" name="id" value={service.id} />
              <label className="stock-field">
                Name
                <input name="name" defaultValue={service.name} required />
              </label>
              <label className="stock-field">
                ₹
                <input name="rate" type="number" min={0} defaultValue={Math.round(service.ratePaise / 100)} required />
              </label>
              <button className="btn btn-solid" type="submit">
                Save
              </button>
              <button className="btn btn-ghost" type="button" onClick={() => setEditing(null)}>
                Cancel
              </button>
            </form>
          ) : (
            <p key={service.id} className="bill-edit-line">
              <strong>{service.name}</strong>
              <span>
                ₹{Math.round(service.ratePaise / 100)}
                <button className="btn btn-ghost" type="button" onClick={() => setEditing(service.id)}>
                  Edit
                </button>
                <form
                  action={deleteServiceFeeAction}
                  onSubmit={(event) => {
                    if (!confirm(`Delete ${service.name}?`)) event.preventDefault();
                  }}
                >
                  <input type="hidden" name="id" value={service.id} />
                  <button className="btn btn-ghost" type="submit">
                    Delete
                  </button>
                </form>
              </span>
            </p>
          ),
        )}
      </div>
    </section>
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
                <form
                  className="stock-edit"
                  action={async (formData) => {
                    await updateInventoryAction(formData);
                    setEditing(null);
                  }}
                >
                  <input type="hidden" name="id" value={item.id} />
                  <label className="stock-field">
                    Name
                    <input name="name" defaultValue={item.name} required />
                  </label>
                  {showSku ? (
                    <label className="stock-field">
                      SKU
                      <input name="sku" defaultValue={item.sku || ""} />
                    </label>
                  ) : (
                    <input type="hidden" name="sku" value={item.sku || ""} />
                  )}
                  <label className="stock-field">
                    Qty
                    <input name="qty" type="number" min={0} defaultValue={item.qty} />
                  </label>
                  <label className="stock-field">
                    Unit
                    <select name="unit" defaultValue={item.unit}>
                      {(UNITS.includes(item.unit) ? UNITS : [item.unit, ...UNITS]).map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="stock-field">
                    Reorder at
                    <input name="reorderAt" type="number" min={0} defaultValue={item.reorderAt} />
                  </label>
                  <label className="stock-field">
                    Sale ₹
                    <input name="price" type="number" min={0} defaultValue={Math.round(item.costPaise / 100)} />
                  </label>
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
