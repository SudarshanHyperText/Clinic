"use client";

import { useState } from "react";

export function HistoryEditor({ saved }: { saved: string[] }) {
  const [items, setItems] = useState(saved);
  const [draft, setDraft] = useState("");

  function add() {
    const label = draft.trim();
    if (!label) return;
    if (items.some((item) => item.toLowerCase() === label.toLowerCase())) {
      setDraft("");
      return;
    }
    setItems((list) => [...list, label]);
    setDraft("");
  }

  return (
    <div>
      {items.length === 0 ? <p className="muted">No conditions yet. Add one below.</p> : null}
      <div className="check-list">
        {items.map((label) => (
          <div key={label} className="history-row">
            <span>{label}</span>
            <input type="hidden" name="conditions" value={label} />
            <button
              type="button"
              className="icon-delete"
              aria-label={`Delete ${label}`}
              onClick={() => setItems((list) => list.filter((item) => item !== label))}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7h16" />
                <path d="M9 7V5h6v2" />
                <path d="M7 7l1 13h8l1-13" />
                <path d="M10 11v6M14 11v6" />
              </svg>
            </button>
          </div>
        ))}
      </div>
      <label>Add condition</label>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="e.g. Thyroid"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="btn btn-ghost" onClick={add}>
          Add
        </button>
      </div>
    </div>
  );
}
