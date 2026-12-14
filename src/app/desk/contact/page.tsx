export default function ContactPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>About</h1>
          <p className="sub">VaidyaDesk is clinic software for an Indian OPD desk.</p>
        </div>
      </div>
      <div className="about">
        <section className="panel">
          <p>
            One practice, one desk. Calendar, queue, patient files, prescriptions, billing, and
            inventory live in the same place. The screens and name are original. This is not a
            marketplace and it is not tied to another clinic product.
          </p>
        </section>
        <div className="about-points">
          <article className="panel">
            <h2>Front desk</h2>
            <p className="muted">Book the day, see who is waiting, and open the file from the slot.</p>
          </article>
          <article className="panel">
            <h2>Clinical file</h2>
            <p className="muted">History, notes, vitals, and prescriptions stay on the patient.</p>
          </article>
          <article className="panel">
            <h2>Ledger</h2>
            <p className="muted">Raise a bill from the last prescription. Stock drops when the invoice is saved.</p>
          </article>
        </div>
        <section className="panel contact-band">
          <div>
            <p className="muted">Contact</p>
            <a className="phone" href="tel:+918237605568">
              +91 82376 05568
            </a>
          </div>
          <div className="contact-actions">
            <a className="btn btn-solid" href="tel:+918237605568">
              Call
            </a>
            <a className="btn btn-whatsapp" href="https://wa.me/918237605568" target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          </div>
        </section>
      </div>
    </>
  );
}
