"use client";

import { useEffect, useState, type ReactNode } from "react";
import { paiseToInr } from "@/lib/money";

type ChartRow = { label: string; billed: number; paid: number };

type Period = "week" | "month" | "year";

const SHOW_KEY = "vd_reports_graphs";

const PERIODS: { id: Period; label: string }[] = [
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
  { id: "year", label: "This year" },
];

export function ReportGraphs({
  actions,
  week,
  month,
  year,
}: {
  actions: ReactNode;
  week: { title: string; range: string; paid: number; billed: number; rows: ChartRow[] };
  month: { title: string; range: string; paid: number; billed: number; rows: ChartRow[] };
  year: { title: string; range: string; paid: number; billed: number; rows: ChartRow[] };
}) {
  const [show, setShow] = useState(false);
  const [period, setPeriod] = useState<Period>("week");

  useEffect(() => {
    const savedShow = localStorage.getItem(SHOW_KEY);
    if (savedShow === "on" || savedShow === "off") setShow(savedShow === "on");
    else setShow(window.matchMedia("(min-width: 900px)").matches);
    setPeriod("week");
  }, []);

  const chart = period === "month" ? month : period === "year" ? year : week;
  const max = Math.max(1, ...chart.rows.map((row) => row.paid));
  const dense = chart.rows.length > 10;

  function toggleShow() {
    const next = !show;
    setShow(next);
    localStorage.setItem(SHOW_KEY, next ? "on" : "off");
    if (next) setPeriod("week");
  }

  return (
    <section className="report-graphs no-print">
      <div className="report-head-actions">
        {actions}
        <button
          type="button"
          className={`graph-switch${show ? " on" : ""}`}
          role="switch"
          aria-checked={show}
          onClick={toggleShow}
        >
          <span className="graph-switch-track" aria-hidden="true">
            <span className="graph-switch-knob" />
          </span>
          Graphs
        </button>
      </div>
      {show ? (
        <>
          <div className="report-graph-periods">
            {PERIODS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={period === item.id ? "on" : ""}
                onClick={() => setPeriod(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <article className="panel report-graphs-body">
            <h2>{chart.title}</h2>
            <p className="muted">
              {chart.range} · collected {paiseToInr(chart.paid)} · billed {paiseToInr(chart.billed)}
            </p>
            <div className={`col-chart${dense ? " is-dense" : ""}`}>
              {chart.rows.map((row) => (
                <div key={row.label}>
                  {dense ? null : <em>{row.paid ? paiseToInr(row.paid) : "—"}</em>}
                  <div className="stem-wrap">
                    <div
                      className="stem"
                      style={{ height: `${Math.max(row.paid ? 6 : 0, (row.paid / max) * 100)}%` }}
                    />
                  </div>
                  <span>{row.label}</span>
                </div>
              ))}
            </div>
          </article>
        </>
      ) : null}
    </section>
  );
}
