const POINTS = [
  {
    title: "Calendar",
    body: "See the week for each doctor. Book a visit from an empty slot, move it, and open the patient from the appointment.",
  },
  {
    title: "Walk-in and queue",
    body: "Add a walk-in inside clinic hours. Mark the visit in queue, with the doctor, or checked out.",
  },
  {
    title: "Patient file",
    body: "Search by name or phone. Keep profile, appointments, and the visit history on one file.",
  },
  {
    title: "Clinical record",
    body: "Save vitals, clinical notes, completed procedures, treatment plans, and uploaded files.",
  },
  {
    title: "Prescriptions",
    body: "Write, edit, and print the prescription from the patient file.",
  },
  {
    title: "Billing",
    body: "Make the bill from a prescription, drugs, supplies, or a saved service. Print it, collect cash, UPI, or card, and edit an unpaid bill.",
  },
  {
    title: "Inventory",
    body: "Keep drugs and supplies with quantity and sale price. Stock drops when the bill is saved.",
  },
  {
    title: "Services and expenses",
    body: "Save clinic services once and pick them on the bill. Record rent, salary, and other expenses.",
  },
  {
    title: "Reports",
    body: "See income, the daily summary, amount still due, and expenses for the dates you choose.",
  },
  {
    title: "Clinic settings",
    body: "Set practice details, morning and evening hours, and the doctors who sit on the calendar.",
  },
  {
    title: "Patient share link",
    body: "The patient can open a link for their records and leave feedback.",
  },
];

export default function ContactPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>About</h1>
          <p className="sub">vaidyaly keeps the clinic day in one desk.</p>
        </div>
      </div>
      <div className="about">
        <section className="panel about-intro">
          <p>
          Vaidyaly is a clinic management software designed to make everyday work simple and organised. From appointments and patient records to prescriptions and billing, everything is managed in one place.

With experience serving thousands of clients across the world, we understand what healthcare professionals need. Our goal is to help clinics save time, work smoothly, and provide better care to every patient.
          </p>
        </section>
        <h2 className="about-provide">What we provide</h2>
        <div className="about-points">
          {POINTS.map((point) => (
            <article className="panel" key={point.title}>
              <h2>{point.title}</h2>
              <p className="muted">{point.body}</p>
            </article>
          ))}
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
