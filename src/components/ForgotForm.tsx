"use client";

import { useActionState } from "react";
import { forgotPasswordAction } from "@/lib/actions";

export function ForgotForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, null);
  if (state?.resetUrl) {
    return (
      <div>
        <p>Password reset is ready. Mail is not connected yet, so use this link within 30 minutes:</p>
        <p>
          <a href={state.resetUrl}>{state.resetUrl}</a>
        </p>
      </div>
    );
  }
  return (
    <form action={action}>
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" required />
      {state?.error ? <p className="err">{state.error}</p> : null}
      <button className="btn btn-solid" style={{ marginTop: 18 }} disabled={pending}>
        {pending ? "Preparing…" : "Reset password"}
      </button>
    </form>
  );
}
