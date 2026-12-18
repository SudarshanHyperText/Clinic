import { logoutAction } from "@/lib/actions";

export function ClinicLocked({ clinicName }: { clinicName: string }) {
  return (
    <main className="locked-gate">
      <img src="/icon.svg" alt="" width={48} height={48} />
      <h1>Service not active</h1>
      <p>
        {clinicName} can sign in, but the desk stays closed until payment is received. Calendar,
        patients, billing, inventory, and reports open after activation.
      </p>
      <form action={logoutAction}>
        <button className="btn" type="submit">
          Sign out
        </button>
      </form>
    </main>
  );
}
