"use client";

import { useActionState } from "react";
import { loginAction } from "@/lib/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action}>
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      {state?.error ? <p className="err">{state.error}</p> : null}
      <button className="btn btn-solid" style={{ marginTop: 18 }} disabled={pending}>
        {pending ? "Opening…" : "Enter desk"}
      </button>
    </form>
  );
}
