import type { ReactNode } from "react";
import Link from "next/link";

export function AuthCard({
  title,
  lede,
  children,
}: {
  title: string;
  lede?: string;
  children: ReactNode;
}) {
  return (
    <div className="login-wrap">
      <div className="panel login-card">
        <Link href="/" className="logo" style={{ marginBottom: 16 }}>
          <img src="/logo.png" alt="vaidyaly" className="logo-img" />
        </Link>
        <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 500, margin: "0 0 8px" }}>{title}</h1>
        {lede ? <p className="muted">{lede}</p> : null}
        {children}
      </div>
    </div>
  );
}
