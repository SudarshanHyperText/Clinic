"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { logoutAction } from "@/lib/actions";
import { isReception, roleLabel } from "@/lib/roles";

const NAV = [
  { href: "/desk/calendar", label: "Calendar", icon: "calendar" },
  { href: "/desk/patients", label: "Patients", icon: "people" },
  { href: "/desk/comms", label: "Communications", icon: "chat" },
  { href: "/desk/reports", label: "Reports", icon: "chart" },
  { href: "/desk/billing", label: "Billing", icon: "bill" },
  { href: "/desk/office", label: "Inventory", icon: "box" },
  { href: "/desk/settings", label: "Settings", icon: "gear" },
  { href: "/desk/contact", label: "Contact", icon: "phone" },
  { href: "/desk/admin", label: "Clinics", icon: "clinics" },
] as const;

function NavIcon({ name }: { name: (typeof NAV)[number]["icon"] }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (name === "calendar") {
    return (
      <svg {...common}>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
        <path d="M8 3.5v3M16 3.5v3M3.5 10h17" />
      </svg>
    );
  }
  if (name === "people") {
    return (
      <svg {...common}>
        <circle cx="9" cy="8" r="3" />
        <path d="M3.5 19.5c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" />
        <circle cx="17" cy="9" r="2.2" />
        <path d="M16.2 15c2.2.3 3.8 1.6 4.3 4.5" />
      </svg>
    );
  }
  if (name === "chat") {
    return (
      <svg {...common}>
        <path d="M5 16.5 3.5 20.5 8 18.8A8.5 8.5 0 1 0 5 16.5Z" />
      </svg>
    );
  }
  if (name === "chart") {
    return (
      <svg {...common}>
        <path d="M4 19.5h16" />
        <path d="M7 19.5v-6M12 19.5V8M17 19.5v-9" />
      </svg>
    );
  }
  if (name === "bill") {
    return (
      <svg {...common}>
        <path d="M7 3.5h10a1 1 0 0 1 1 1V21l-2.2-1.4L13.5 21 11 19.6 8.2 21 6 19.6V4.5a1 1 0 0 1 1-1Z" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </svg>
    );
  }
  if (name === "box") {
    return (
      <svg {...common}>
        <path d="M3.5 8 12 4l8.5 4L12 12 3.5 8Z" />
        <path d="M3.5 8v8L12 20l8.5-4V8" />
        <path d="M12 12v8" />
      </svg>
    );
  }
  if (name === "gear") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M5.8 5.8l1.6 1.6M16.6 16.6l1.6 1.6M18.2 5.8l-1.6 1.6M7.4 16.6l-1.6 1.6" />
      </svg>
    );
  }
  if (name === "clinics") {
    return (
      <svg {...common}>
        <path d="M4 20.5V9.5L12 4l8 5.5v11" />
        <path d="M9 20.5v-6h6v6" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M8.2 3.8h2.2l1 3.4-1.8 1.1a11 11 0 0 0 5.1 5.1l1.1-1.8 3.4 1v2.2A1.8 1.8 0 0 1 17.4 20 14.2 14.2 0 0 1 4 6.6a1.8 1.8 0 0 1 1.8-1.8h2.4Z" />
    </svg>
  );
}

export function DeskChrome({
  userName,
  role,
  showAdmin = false,
  children,
}: {
  userName: string;
  role: string;
  showAdmin?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const items = NAV.filter((item) => {
    if (item.href === "/desk/admin") return showAdmin;
    if (!isReception(role)) return true;
    return !["/desk/reports", "/desk/office", "/desk/settings"].includes(item.href);
  });
  const tabsRef = useRef<HTMLDivElement>(null);
  const [moreLeft, setMoreLeft] = useState(false);
  const [moreRight, setMoreRight] = useState(false);

  useEffect(() => {
    const el = tabsRef.current;
    if (!el) return;
    const update = () => {
      setMoreLeft(el.scrollLeft > 4);
      setMoreRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [items.length]);

  function scrollTabs(direction: -1 | 1) {
    tabsRef.current?.scrollBy({ left: direction * 140, behavior: "smooth" });
  }

  return (
    <div className="desk-shell">
      <header className="mobile-bar">
        <Link href="/desk/calendar" className="brand">
          <img src="/logo.png" alt="vaidyaly" className="logo-img" />
        </Link>
      </header>
      <aside className="desk-nav">
        <Link href="/desk/calendar" className="brand desk-brand">
          <img src="/logo.png" alt="vaidyaly" className="logo-img" />
        </Link>
        <nav>
          {items.map((item) => {
            const on = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link key={item.href} href={item.href} className={on ? "on" : ""}>
                <NavIcon name={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <form action={logoutAction} className="nav-foot">
          <p>
            {userName}
            <small>{roleLabel(role)}</small>
          </p>
          <button type="submit">Sign out</button>
        </form>
      </aside>
      <div className="desk-main">{children}</div>
      <nav className="mobile-tabs" aria-label="Sections">
        {moreLeft ? (
          <button
            type="button"
            className="mobile-tabs-hint left"
            aria-label="Previous sections"
            onClick={() => scrollTabs(-1)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M14.5 6.5 9 12l5.5 5.5" />
            </svg>
          </button>
        ) : null}
        <div className="mobile-tabs-scroll" ref={tabsRef}>
          {items.map((item) => {
            const on = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link key={item.href} href={item.href} className={on ? "on" : ""}>
                <NavIcon name={item.icon} />
                {item.label}
              </Link>
            );
          })}
          <form action={logoutAction}>
            <button type="submit">Sign out</button>
          </form>
        </div>
        {moreRight ? (
          <button
            type="button"
            className="mobile-tabs-hint right"
            aria-label="More sections"
            onClick={() => scrollTabs(1)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M9.5 6.5 15 12l-5.5 5.5" />
            </svg>
          </button>
        ) : null}
      </nav>
    </div>
  );
}
