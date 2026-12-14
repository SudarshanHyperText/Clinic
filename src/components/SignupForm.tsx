"use client";

import { useActionState } from "react";
import { signupAction } from "@/lib/actions";

export function SignupForm() {
  const [state, action, pending] = useActionState(signupAction, null);
  return (
    <form action={action}>
      <label htmlFor="name">Your name</label>
      <input id="name" name="name" autoComplete="name" required />
      <label htmlFor="clinicName">Clinic name</label>
      <input id="clinicName" name="clinicName" required />
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" required />
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      <label htmlFor="confirm">Confirm password</label>
      <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      {state?.error ? <p className="err">{state.error}</p> : null}
      <button className="btn btn-solid" style={{ marginTop: 18 }} disabled={pending}>
        {pending ? "Creating…" : "Create clinic"}
      </button>
    </form>
  );
}
