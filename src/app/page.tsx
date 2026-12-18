import Link from "next/link";

const FEATURES = [
  {
    title: "Day board",
    body: "Book, move, confirm and walk in. Queue shows who is waiting, with the doctor, or checked out.",
  },
  {
    title: "People file",
    body: "Search by name, phone or last four of Aadhaar. Groups, history, vitals and Rx in one record.",
  },
  {
    title: "Chart & plan",
    body: "Clinical notes, prescriptions, completed procedures and open treatment plans — your wording, your templates.",
  },
  {
    title: "Ledger",
    body: "Line-item invoices, cash / UPI / card, auto receipt numbers. Optional gateway hook for later.",
  },
  {
    title: "Outreach",
    body: "Confirmations, reminders, follow-ups and bulk notes. Demo logs SMS; plug a real sender on the VPS.",
  },
  {
    title: "Stores & pulse",
    body: "Consumables, expenses, collection reports. Patient can open a share link for records and feedback.",
  },
];

export default function Home() {
  return (
    <div className="marketing">
      <header className="marketing-nav">
        <div className="logo">
          <img src="/icon.svg" alt="" width={36} height={36} className="mark" />
          VaidyaCare
        </div>
        <Link className="btn btn-solid" href="/login">
          Open the desk
        </Link>
      </header>
      <section className="hero">
        <div>
          <h1>The front desk, from the first walk-in to the bill.</h1>
          <p className="lede">
            VaidyaCare keeps the day in one place: who is waiting, the patient
            file, the prescription, and what they pay. Made for a clinic with
            one or two doctors.
          </p>
          <div className="cta-row">
            <Link className="btn btn-solid" href="/login">
              Sign in or start with Google
            </Link>
            <a className="btn btn-ghost" href="#modules">
              See modules
            </a>
          </div>
        </div>
        <div className="panel intro-card">
          <h2>A visit, in three steps</h2>
          <ol>
            <li>
              <strong>The queue.</strong> The week sits on the calendar. Walk-ins,
              waiting, and who is with the doctor stay on the side.
            </li>
            <li>
              <strong>The file.</strong> History, vitals, notes and the
              prescription stay on that patient, ready for the next visit.
            </li>
            <li>
              <strong>The bill.</strong> The last prescription and the store
              land on the invoice. Stock drops when the bill is saved.
            </li>
          </ol>
        </div>
      </section>
      <section id="modules" className="feature-grid">
        {FEATURES.map((f) => (
          <article key={f.title}>
            <h3>{f.title}</h3>
            <p>{f.body}</p>
          </article>
        ))}
      </section>
      <footer className="foot">
        <p>India's best clinic software</p>
        <p className="foot-contact">
          Contact
          <a href="tel:+918237605568">+91 82376 05568</a>
        </p>
      </footer>
    </div>
  );
}
