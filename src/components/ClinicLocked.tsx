import { logoutAction } from "@/lib/actions";

export function ClinicLocked({ clinicName }: { clinicName: string }) {
  return (
    <main className="locked-gate">
      <img src="/icon.svg" alt="" width={48} height={48} />
      <h1>Service not active</h1>
      <p>
        {clinicName} can sign in, but the desk stays closed until payment is received. Call or
        WhatsApp to pay and start the service.
      </p>
      <a className="locked-phone" href="tel:+918237605568">
        +91 82376 05568
      </a>
      <div className="locked-actions">
        <a className="btn btn-solid" href="tel:+918237605568">
          Call
        </a>
        <a className="btn btn-whatsapp" href="https://wa.me/918237605568" target="_blank" rel="noreferrer">
          WhatsApp
        </a>
      </div>
      <form action={logoutAction}>
        <button className="btn" type="submit">
          Sign out
        </button>
      </form>
    </main>
  );
}
