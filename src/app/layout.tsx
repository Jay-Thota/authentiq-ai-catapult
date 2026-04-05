import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Authentiq AI",
  description:
    "Authentiq AI helps marketplaces surface verified-human reviews and rank them with ML—before shoppers see spam or noise.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[radial-gradient(circle_at_top,_rgba(252,211,77,0.28),_transparent_35%),linear-gradient(180deg,#fff8ec_0%,#f8fafc_38%,#ffffff_100%)] text-slate-950">
        <div className="mx-auto flex min-h-full w-full max-w-7xl flex-col px-5 pb-10 pt-5 sm:px-8">
          <header className="sticky top-4 z-20 rounded-full border border-white/70 bg-white/80 px-5 py-4 shadow-[0_18px_60px_-35px_rgba(15,23,42,0.35)] backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Link href="/" className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-950">
                Authentiq AI
              </Link>
              <nav className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                <Link href="/dashboard" className="rounded-full px-3 py-2 transition hover:bg-slate-100 hover:text-slate-950">
                  Dashboard
                </Link>
                <Link href="/products/echo-brew-smart-mug" className="rounded-full px-3 py-2 transition hover:bg-slate-100 hover:text-slate-950">
                  Products
                </Link>
                <Link href="/admin" className="rounded-full px-3 py-2 transition hover:bg-slate-100 hover:text-slate-950">
                  Admin
                </Link>
              </nav>
            </div>
          </header>
          <main className="flex-1 pt-6">{children}</main>
        </div>
      </body>
    </html>
  );
}
