import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit } from "next/font/google";
import "./globals.css";

const sans = Outfit({
  variable: "--font-sans",
  subsets: ["latin"],
});

const serif = Fraunces({
  variable: "--font-serif",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "vaidyaly — clinic operations",
  icons: { icon: "/logo-mark.png", apple: "/apple-icon.png" },
  description:
    "Appointments, records, billing and reminders for Indian OPD practices. Independent software — not affiliated with any marketplace.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "vaidyaly" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${serif.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
