"use client";

import { useActionState } from "react";
import { resetPasswordAction } from "@/lib/actions";

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, null);
  return (
    <form action={action}>
      <input type="hidden" name="token" value={token} />
      <label htmlFor="password">New password</label>
      <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      <label htmlFor="confirm">Confirm password</label>
      <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      {state?.error ? <p className="err">{state.error}</p> : null}
      <button className="btn btn-solid" style={{ marginTop: 18 }} disabled={pending}>
        {pending ? "Saving…" : "Save and enter"}
      </button>
    </form>
  );
}
