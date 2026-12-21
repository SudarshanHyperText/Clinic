import {
  eachDayOfInterval,
  eachMonthOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "date-fns";
import Link from "next/link";
import { PrintButton } from "@/components/PrintButton";
import { ReportGraphs } from "@/components/ReportGraphs";
import { inr2 } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/session";

const CATS = [
  { id: "income", label: "Income" },
  { id: "daily", label: "Daily summary" },
  { id: "due", label: "Amount due" },
  { id: "expenses", label: "Expenses" },
] as const;

const KINDS = [
  { id: "invoices", label: "All invoices" },
  { id: "daily", label: "Daily invoiced income" },
  { id: "monthly", label: "Monthly invoiced income" },
  { id: "taxed", label: "Taxed invoiced income" },
  { id: "doctor", label: "Invoiced income for each clinician" },
  { id: "procedure", label: "Invoiced income for each procedure" },
  { id: "group", label: "Invoiced income for each patient group" },
  { id: "product", label: "Invoiced income for each line item" },
] as const;

type Line = { label: string; amountPaise: number };

function parseLines(raw: string): Line[] {
  try {
    const v = JSON.parse(raw) as Line[];
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function ReportMoneyRow({
  title,
  amount,
  detail,
}: {
  title: string;
  amount: string;
  detail?: string;
}) {
  return (
    <div className="report-card">
      <div>
        <strong>{title}</strong>
        {detail ? <p className="muted">{detail}</p> : null}
      </div>
      <span className="report-card-amount">{amount}</span>
    </div>
  );
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; kind?: string; cat?: string }>;
}) {
  const session = await readSession();
  if (!session) return null;
  const sp = await searchParams;
  const kind = KINDS.some((k) => k.id === sp.kind) ? sp.kind! : "invoices";
  const cat = CATS.some((c) => c.id === sp.cat) ? sp.cat! : "income";
  const fromStr = sp.from || format(new Date(Date.now() - 1000 * 60 * 60 * 24 * 30), "yyyy-MM-dd");
  const toStr = sp.to || format(new Date(), "yyyy-MM-dd");
  const from = startOfDay(parseISO(fromStr));
  const to = endOfDay(parseISO(toStr));

  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
  const yearStart = startOfYear(today);
  const chartFrom = yearStart;
  const chartInvoices = await prisma.invoice.findMany({
    where: {
      clinicId: session.clinicId,
      createdAt: { gte: chartFrom, lte: endOfDay(today) },
    },
    select: { createdAt: true, totalPaise: true, paidPaise: true },
  });
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd }).map((day) => {
    const key = format(day, "yyyy-MM-dd");
    const rows = chartInvoices.filter((inv) => format(inv.createdAt, "yyyy-MM-dd") === key);
    return {
      label: format(day, "EEE"),
      billed: rows.reduce((sum, inv) => sum + inv.totalPaise, 0),
      paid: rows.reduce((sum, inv) => sum + inv.paidPaise, 0),
    };
  });
  const yearMonths = eachMonthOfInterval({ start: yearStart, end: today }).map((month) => {
    const key = format(month, "yyyy-MM");
    const rows = chartInvoices.filter((inv) => format(inv.createdAt, "yyyy-MM") === key);
    return {
      label: format(month, "MMM"),
      billed: rows.reduce((sum, inv) => sum + inv.totalPaise, 0),
      paid: rows.reduce((sum, inv) => sum + inv.paidPaise, 0),
    };
  });
  const weekPaid = weekDays.reduce((sum, day) => sum + day.paid, 0);
  const weekBilled = weekDays.reduce((sum, day) => sum + day.billed, 0);
  const yearPaid = yearMonths.reduce((sum, month) => sum + month.paid, 0);
  const yearBilled = yearMonths.reduce((sum, month) => sum + month.billed, 0);
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd }).map((day) => {
    const key = format(day, "yyyy-MM-dd");
    const rows = chartInvoices.filter((inv) => format(inv.createdAt, "yyyy-MM-dd") === key);
    return {
      label: format(day, "d"),
      billed: rows.reduce((sum, inv) => sum + inv.totalPaise, 0),
      paid: rows.reduce((sum, inv) => sum + inv.paidPaise, 0),
    };
  });
  const monthPaid = monthDays.reduce((sum, day) => sum + day.paid, 0);
  const monthBilled = monthDays.reduce((sum, day) => sum + day.billed, 0);

  const invoices = await prisma.invoice.findMany({
    where: {
      clinicId: session.clinicId,
      createdAt: { gte: from, lte: to },
    },
    include: { patient: { include: { group: true } } },
    orderBy: { createdAt: "asc" },
  });

  const todayStr = format(today, "yyyy-MM-dd");
  const weekFrom = format(weekStart, "yyyy-MM-dd");
  const weekTo = format(weekEnd, "yyyy-MM-dd");
  const monthFrom = format(startOfMonth(today), "yyyy-MM-dd");
  const [payments, openInvoices, expenses] = await Promise.all([
    prisma.payment.findMany({
      where: {
        createdAt: { gte: from, lte: to },
        invoice: { clinicId: session.clinicId },
      },
      include: { invoice: { include: { patient: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.invoice.findMany({
      where: { clinicId: session.clinicId, status: { not: "paid" } },
      include: { patient: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.expense.findMany({
      where: { clinicId: session.clinicId, spentOn: { gte: from, lte: to } },
      orderBy: { spentOn: "desc" },
    }),
  ]);
  const dueInvoices = openInvoices.filter((inv) => inv.paidPaise < inv.totalPaise);
  const dueByPatient = new Map<string, { name: string; bills: number; due: number }>();
  for (const inv of dueInvoices) {
    const cur = dueByPatient.get(inv.patientId) || { name: inv.patient.name, bills: 0, due: 0 };
    cur.bills += 1;
    cur.due += inv.totalPaise - inv.paidPaise;
    dueByPatient.set(inv.patientId, cur);
  }
  const collected = payments.reduce((sum, payment) => sum + payment.amountPaise, 0);
  const byMethod = new Map<string, number>();
  for (const payment of payments) {
    byMethod.set(payment.method, (byMethod.get(payment.method) || 0) + payment.amountPaise);
  }
  const expenseTotal = expenses.reduce((sum, expense) => sum + expense.amountPaise, 0);

  const cost = invoices.reduce((s, i) => s + i.totalPaise, 0);
  const discount = 0;
  const tax = 0;
  const paid = invoices.reduce((s, i) => s + i.paidPaise, 0);
  const q = (extra: Record<string, string>) => {
    const p = new URLSearchParams({ from: fromStr, to: toStr, cat, kind, ...extra });
    return `/desk/reports?${p.toString()}`;
  };

  const daily = new Map<string, { cost: number; paid: number }>();
  for (const inv of invoices) {
    const key = format(inv.createdAt, "yyyy-MM-dd");
    const cur = daily.get(key) || { cost: 0, paid: 0 };
    cur.cost += inv.totalPaise;
    cur.paid += inv.paidPaise;
    daily.set(key, cur);
  }
  const dailyRows = [...daily.entries()].sort(([a], [b]) => a.localeCompare(b));
  const dailyMax = Math.max(1, ...dailyRows.map(([, v]) => v.cost));

  const monthly = new Map<string, { cost: number; paid: number }>();
  for (const inv of invoices) {
    const key = format(inv.createdAt, "yyyy-MM");
    const cur = monthly.get(key) || { cost: 0, paid: 0 };
    cur.cost += inv.totalPaise;
    cur.paid += inv.paidPaise;
    monthly.set(key, cur);
  }

  const byProcedure = new Map<string, number>();
  for (const inv of invoices) {
    for (const line of parseLines(inv.lines)) {
      byProcedure.set(line.label, (byProcedure.get(line.label) || 0) + line.amountPaise);
    }
  }

  const byGroup = new Map<string, number>();
  for (const inv of invoices) {
    const g = inv.patient.group?.name || "Ungrouped";
    byGroup.set(g, (byGroup.get(g) || 0) + inv.totalPaise);
  }

  return (
    <>
      <div className="page-head no-print">
        <div>
          <h1>Reports</h1>
          <p className="sub">Income from the ledger — original desk reports, not a marketplace export.</p>
        </div>
      </div>

      <ReportGraphs
        actions={<PrintButton />}
        week={{
          title: "This week",
          range: `${format(weekStart, "d MMM")} – ${format(weekEnd, "d MMM")}`,
          paid: weekPaid,
          billed: weekBilled,
          rows: weekDays,
        }}
        month={{
          title: "This month",
          range: `${format(monthStart, "d MMM")} – ${format(monthEnd, "d MMM")}`,
          paid: monthPaid,
          billed: monthBilled,
          rows: monthDays,
        }}
        year={{
          title: "This year",
          range: `${format(yearStart, "MMM yyyy")} – ${format(today, "MMM yyyy")}`,
          paid: yearPaid,
          billed: yearBilled,
          rows: yearMonths,
        }}
      />

      <form className="report-filters no-print panel" method="get">
        <div>
          <label>Category</label>
          <select name="cat" defaultValue={cat}>
            {CATS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        {cat === "income" ? (
          <div className="report-kind-field">
            <label>Report</label>
            <select name="kind" defaultValue={kind}>
              {KINDS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <input type="hidden" name="kind" value={kind} />
        )}
        <div>
          <label>From</label>
          <input type="date" name="from" defaultValue={fromStr} />
        </div>
        <div>
          <label>To</label>
          <input type="date" name="to" defaultValue={toStr} />
        </div>
        <button className="btn btn-solid" type="submit">
          Apply
        </button>
        <div className="report-range-chips">
          <Link className="btn btn-ghost" href={`/desk/reports?cat=${cat}&kind=${kind}&from=${todayStr}&to=${todayStr}`}>
            Today
          </Link>
          <Link className="btn btn-ghost" href={`/desk/reports?cat=${cat}&kind=${kind}&from=${weekFrom}&to=${weekTo}`}>
            This week
          </Link>
          <Link className="btn btn-ghost" href={`/desk/reports?cat=${cat}&kind=${kind}&from=${monthFrom}&to=${todayStr}`}>
            This month
          </Link>
        </div>
      </form>

      {cat === "daily" ? (
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>
            Daily summary · {format(from, "d MMM yyyy")} – {format(to, "d MMM yyyy")}
          </h2>
          <div className="summary-pills">
            <div>
              <span>Billed</span>
              <strong>{inr2(cost)}</strong>
            </div>
            <div>
              <span>Collected</span>
              <strong>{inr2(collected)}</strong>
            </div>
            <div>
              <span>Still due on these bills</span>
              <strong>{inr2(Math.max(0, cost - paid))}</strong>
            </div>
          </div>
          <h3>By payment mode</h3>
          {byMethod.size === 0 ? <p className="muted">No payment collected in this range.</p> : null}
          <div className="report-cards">
            {[...byMethod.entries()].map(([method, amount]) => (
              <ReportMoneyRow key={method} title={method} amount={inr2(amount)} />
            ))}
          </div>
          <table className="table report-table-desk">
            <thead>
              <tr>
                <th>Mode</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {[...byMethod.entries()].map(([method, amount]) => (
                <tr key={method}>
                  <td>{method}</td>
                  <td>{inr2(amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Bills</h3>
          {invoices.length === 0 ? <p className="muted">No bills in this range.</p> : null}
          <div className="report-cards">
            {invoices.map((inv) => (
              <article className="report-bill" key={inv.id}>
                <div className="report-bill-top">
                  <strong>{inv.patient.name}</strong>
                  <span>{inr2(inv.totalPaise)}</span>
                </div>
                <div className="report-bill-meta">
                  <span>
                    {inv.displayId} · {format(inv.createdAt, "d MMM")}
                  </span>
                  <span>Paid {inr2(inv.paidPaise)}</span>
                </div>
              </article>
            ))}
          </div>
          <table className="table report-table-desk">
            <thead>
              <tr>
                <th>Bill</th>
                <th>Patient</th>
                <th>Billed</th>
                <th>Paid</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td>{inv.displayId}</td>
                  <td>
                    <Link href={`/desk/patients/${inv.patientId}`}>{inv.patient.name}</Link>
                  </td>
                  <td>{inr2(inv.totalPaise)}</td>
                  <td>{inr2(inv.paidPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {cat === "due" ? (
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Amount due</h2>
          <p className="muted">Outstanding now · {inr2([...dueByPatient.values()].reduce((sum, row) => sum + row.due, 0))}</p>
          {dueByPatient.size === 0 ? <p className="muted">Nothing pending.</p> : null}
          <div className="report-cards">
            {[...dueByPatient.entries()]
              .sort((a, b) => b[1].due - a[1].due)
              .map(([id, row]) => (
                <ReportMoneyRow
                  key={id}
                  title={row.name}
                  amount={inr2(row.due)}
                  detail={`${row.bills} bill${row.bills === 1 ? "" : "s"}`}
                />
              ))}
          </div>
          <table className="table report-table-desk">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Bills</th>
                <th>Due</th>
              </tr>
            </thead>
            <tbody>
              {[...dueByPatient.entries()]
                .sort((a, b) => b[1].due - a[1].due)
                .map(([id, row]) => (
                  <tr key={id}>
                    <td>
                      <Link href={`/desk/patients/${id}`}>{row.name}</Link>
                    </td>
                    <td>{row.bills}</td>
                    <td>{inr2(row.due)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {cat === "expenses" ? (
        <section className="panel">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>
            Expenses · {format(from, "d MMM yyyy")} – {format(to, "d MMM yyyy")}
          </h2>
          <p className="muted">Spent {inr2(expenseTotal)}</p>
          {expenses.length === 0 ? <p className="muted">No expenses in this range.</p> : null}
          <div className="report-cards">
            {expenses.map((expense) => (
              <ReportMoneyRow
                key={expense.id}
                title={expense.category}
                amount={inr2(expense.amountPaise)}
                detail={`${format(expense.spentOn, "d MMM yyyy")}${expense.note ? ` · ${expense.note}` : ""}`}
              />
            ))}
          </div>
          <table className="table report-table-desk">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Note</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense.id}>
                  <td>{format(expense.spentOn, "d MMM yyyy")}</td>
                  <td>{expense.category}</td>
                  <td>{expense.note || "—"}</td>
                  <td>{inr2(expense.amountPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {cat === "income" ? (
      <div className="report-layout">
        <div>
          <p className="muted">
            {KINDS.find((k) => k.id === kind)?.label} · {format(from, "d MMM yyyy")} –{" "}
            {format(to, "d MMM yyyy")}
          </p>

          <div className="summary-pills">
            <div>
              <span>Cost (INR)</span>
              <strong>{inr2(cost)}</strong>
            </div>
            <div>
              <span>Discount (INR)</span>
              <strong>{inr2(discount)}</strong>
            </div>
            <div>
              <span>Income after discount</span>
              <strong>{inr2(cost - discount)}</strong>
            </div>
            <div>
              <span>Tax (INR)</span>
              <strong>{inr2(tax)}</strong>
            </div>
            <div>
              <span>Invoice amount</span>
              <strong>{inr2(cost)}</strong>
            </div>
            <div>
              <span>Amount paid</span>
              <strong>{inr2(paid)}</strong>
            </div>
          </div>

          {kind === "daily" ? (
            <section className="panel">
              <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Daily invoiced income</h2>
              {dailyRows.length === 0 ? <p className="muted">No invoices in this range.</p> : null}
              {dailyRows.map(([day, v]) => (
                <div key={day} className="bar-row">
                  <span>{format(parseISO(day), "d MMM")}</span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(v.cost / dailyMax) * 100}%` }} />
                  </div>
                  <span>{inr2(v.cost)}</span>
                </div>
              ))}
              <div className="report-cards" style={{ marginTop: 16 }}>
                {dailyRows.map(([day, v]) => (
                  <ReportMoneyRow
                    key={day}
                    title={format(parseISO(day), "d MMM yyyy")}
                    amount={inr2(v.cost)}
                    detail={`Paid ${inr2(v.paid)}`}
                  />
                ))}
              </div>
              <table className="table report-table-desk" style={{ marginTop: 16 }}>
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Cost</th>
                    <th>Discount</th>
                    <th>Invoice amount</th>
                    <th>Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {dailyRows.map(([day, v]) => (
                    <tr key={day}>
                      <td>{format(parseISO(day), "d MMM yyyy")}</td>
                      <td>{inr2(v.cost)}</td>
                      <td>{inr2(0)}</td>
                      <td>{inr2(v.cost)}</td>
                      <td>{inr2(v.paid)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          {kind === "monthly" ? (
            <section className="panel">
              <div className="report-cards">
                {[...monthly.entries()].map(([m, v]) => (
                  <ReportMoneyRow key={m} title={m} amount={inr2(v.cost)} detail={`Paid ${inr2(v.paid)}`} />
                ))}
              </div>
              <table className="table report-table-desk">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Invoice amount</th>
                    <th>Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {[...monthly.entries()].map(([m, v]) => (
                    <tr key={m}>
                      <td>{m}</td>
                      <td>{inr2(v.cost)}</td>
                      <td>{inr2(v.paid)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          {kind === "procedure" || kind === "product" ? (
            <section className="panel">
              <div className="report-cards">
                {[...byProcedure.entries()].map(([label, amt]) => (
                  <ReportMoneyRow key={label} title={label} amount={inr2(amt)} />
                ))}
              </div>
              <table className="table report-table-desk">
                <thead>
                  <tr>
                    <th>Line</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {[...byProcedure.entries()].map(([label, amt]) => (
                    <tr key={label}>
                      <td>{label}</td>
                      <td>{inr2(amt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          {kind === "group" ? (
            <section className="panel">
              <div className="report-cards">
                {[...byGroup.entries()].map(([g, amt]) => (
                  <ReportMoneyRow key={g} title={g} amount={inr2(amt)} />
                ))}
              </div>
              <table className="table report-table-desk">
                <thead>
                  <tr>
                    <th>Group</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {[...byGroup.entries()].map(([g, amt]) => (
                    <tr key={g}>
                      <td>{g}</td>
                      <td>{inr2(amt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          {kind === "doctor" ? (
            <section className="panel">
              <p className="hint">
                Bills are not tagged to a clinician yet. Income for the range: {inr2(cost)}.
              </p>
            </section>
          ) : null}

          {(kind === "invoices" || kind === "taxed") && (
            <section className="panel">
              <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Details</h2>
              <div className="report-cards">
                {invoices.map((inv) => {
                  const lines = parseLines(inv.lines);
                  const due = Math.max(0, inv.totalPaise - inv.paidPaise);
                  return (
                    <article className="report-bill" key={inv.id}>
                      <div className="report-bill-top">
                        <strong>{inv.patient.name}</strong>
                        <span>{inr2(inv.totalPaise)}</span>
                      </div>
                      <div className="report-bill-meta">
                        <span>
                          {inv.displayId} · {format(inv.createdAt, "d MMM yyyy")}
                        </span>
                        <span>{due > 0 ? `Due ${inr2(due)}` : `Paid ${inr2(inv.paidPaise)}`}</span>
                      </div>
                      <p className="muted">{lines.map((l) => l.label).join(", ") || "—"}</p>
                    </article>
                  );
                })}
              </div>
              <table className="table report-table-desk">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>Invoice</th>
                    <th>Patient</th>
                    <th>Treatments</th>
                    <th>Cost</th>
                    <th>Discount</th>
                    <th>Tax</th>
                    <th>Invoice amt</th>
                    <th>Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv, i) => {
                    const lines = parseLines(inv.lines);
                    return (
                      <tr key={inv.id}>
                        <td>{i + 1}</td>
                        <td>{format(inv.createdAt, "d MMM yyyy")}</td>
                        <td>{inv.displayId}</td>
                        <td>
                          <Link href={`/desk/patients/${inv.patientId}`}>{inv.patient.name}</Link>
                        </td>
                        <td>{lines.map((l) => l.label).join(", ") || "—"}</td>
                        <td>{inr2(inv.totalPaise)}</td>
                        <td>{inr2(0)}</td>
                        <td>{inr2(0)}</td>
                        <td>{inr2(inv.totalPaise)}</td>
                        <td>{inr2(inv.paidPaise)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {invoices.length === 0 ? <p className="muted">No invoices in this range.</p> : null}
            </section>
          )}
        </div>

        <aside className="panel related report-related-desk no-print">
          <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Related reports</h2>
          {KINDS.map((k) => (
            <Link key={k.id} href={q({ kind: k.id })} className={kind === k.id ? "active" : ""}>
              {k.label}
            </Link>
          ))}
        </aside>
      </div>
      ) : null}
    </>
  );
}
