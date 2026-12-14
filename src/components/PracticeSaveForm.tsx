"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { saveClinicAction } from "@/lib/actions";

export function PracticeSaveForm({ children }: { children: ReactNode }) {
  const [state, action] = useActionState(saveClinicAction, null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!state?.saved) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 2200);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <form action={action} className="form-grid two">
      {children}
      {visible ? (
        <div className="save-toast" role="status">
          <span>Saved</span>
        </div>
      ) : null}
    </form>
  );
}

export function SavePracticeButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-solid" type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save practice"}
    </button>
  );
}
