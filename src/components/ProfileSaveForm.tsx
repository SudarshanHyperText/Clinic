"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { updatePatientAction } from "@/lib/actions";

export function ProfileSaveForm({ children }: { children: ReactNode }) {
  const [state, action] = useActionState(updatePatientAction, null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!state?.saved) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 2200);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <form action={action} className="profile-split">
      {children}
      {visible ? (
        <div className="save-toast" role="status">
          <span>Saved</span>
        </div>
      ) : null}
    </form>
  );
}

export function SaveProfileButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-solid" style={{ marginTop: 16 }} type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save profile"}
    </button>
  );
}
