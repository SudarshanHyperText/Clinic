"use client";

import { useActionState } from "react";
import {
  addReceptionistAction,
  resetReceptionistPasswordAction,
  setReceptionistActiveAction,
} from "@/lib/actions";
import { roleLabel } from "@/lib/roles";

type StaffUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
};

export function StaffDesk({ users }: { users: StaffUser[] }) {
  const [addState, addAction, addPending] = useActionState(addReceptionistAction, null);
  const [resetState, resetAction, resetPending] = useActionState(resetReceptionistPasswordAction, null);

  return (
    <section className="panel staff-panel">
      <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Practice staff</h2>
      <p className="hint">
        Receptionists sign in on the same login page with their own email. They book visits on this
        clinic calendar, so the doctor sees the appointment at once.
      </p>
      <div className="staff-list">
        {users.map((user) => (
          <article key={user.id} className="staff-row">
            <div>
              <strong>{user.name}</strong>
              <p className="muted">
                {roleLabel(user.role)} · {user.email}
              </p>
              <span className={user.active ? "chip" : "chip warn"}>
                {user.active ? "Login on" : "Login off"}
              </span>
            </div>
            {user.role === "RECEPTION" ? (
              <div className="staff-actions">
                <form action={resetAction} className="staff-reset">
                  <input type="hidden" name="id" value={user.id} />
                  <input
                    name="password"
                    type="password"
                    minLength={8}
                    placeholder="New password"
                    autoComplete="new-password"
                    required
                  />
                  <button className="btn btn-ghost" type="submit" disabled={resetPending}>
                    Set password
                  </button>
                </form>
                <form action={setReceptionistActiveAction}>
                  <input type="hidden" name="id" value={user.id} />
                  <input type="hidden" name="active" value={user.active ? "0" : "1"} />
                  <button className="btn btn-ghost" type="submit">
                    {user.active ? "Turn off login" : "Turn on login"}
                  </button>
                </form>
              </div>
            ) : null}
          </article>
        ))}
      </div>
      {resetState?.error ? <p className="err">{resetState.error}</p> : null}
      {resetState?.saved ? <p className="hint">Password updated. Give the new password to the receptionist.</p> : null}
      <form action={addAction} className="form-grid staff-add">
        <h3>Add receptionist</h3>
        <div>
          <label>Name</label>
          <input name="name" required />
        </div>
        <div>
          <label>Email</label>
          <input name="email" type="email" required />
        </div>
        <div>
          <label>Password</label>
          <input name="password" type="password" minLength={8} autoComplete="new-password" required />
        </div>
        <p className="hint">Password needs at least 8 characters. Tell the receptionist this email and password.</p>
        {addState?.error ? <p className="err">{addState.error}</p> : null}
        {addState?.saved ? <p className="hint">Receptionist added. They can sign in now.</p> : null}
        <button className="btn btn-solid" type="submit" disabled={addPending}>
          {addPending ? "Adding…" : "Add receptionist"}
        </button>
      </form>
    </section>
  );
}
