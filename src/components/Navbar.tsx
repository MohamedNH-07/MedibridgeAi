"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bot,
  Calendar,
  Clock,
  LogOut,
  Menu,
  PhoneCall,
  SearchCheck,
  ShieldCheck,
  Stethoscope,
  X,
} from "lucide-react";
import type { SessionUser } from "@/lib/session";

interface NavbarProps {
  user: SessionUser | null;
}

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isHome = pathname === "/";
  const prefix = isHome ? "" : "/";

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
      setMenuOpen(false);
    }
  }

  const navLinkClass = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      active
        ? "bg-teal-50 text-teal-800"
        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
    }`;

  return (
    <header className="sticky top-0 z-40">
      {/* Top Clinical Utility Strip */}
      <div className="bg-slate-950 text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-rose-300">
              <PhoneCall className="h-3.5 w-3.5 text-rose-400" />
              <span>
                Medical Emergency? Call <strong className="text-white">1990</strong>{" "}
                (Suwa Seriya)
              </span>
            </span>
            <span className="hidden items-center gap-1.5 text-slate-400 md:inline-flex">
              <Clock className="h-3.5 w-3.5 text-teal-400" />
              Clinic Hours: Mon–Sun, 08:30 – 19:30
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/track"
              className="inline-flex items-center gap-1 font-medium text-teal-300 transition hover:text-white"
            >
              <SearchCheck className="h-3.5 w-3.5" />
              Track Booking
            </Link>
            <Link
              href="/doctor/login"
              className="hidden text-slate-400 transition hover:text-white sm:inline"
            >
              Clinician Portal
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="border-b border-slate-200/80 bg-white/90 backdrop-blur-lg">
        <nav
          className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8"
          aria-label="Primary navigation"
        >
          <Link
            href="/"
            className="flex items-center gap-2.5 text-slate-900 focus:outline-none"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-sm shadow-teal-600/20">
              <Activity className="h-5 w-5" />
            </span>
            <div className="leading-none">
              <span className="text-lg font-extrabold tracking-tight">
                MediBridge <span className="text-teal-600">AI</span>
              </span>
              <span className="block text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Digital Health Network
              </span>
            </div>
          </Link>

          {/* Desktop links */}
          <div className="hidden items-center gap-1 lg:flex">
            <Link href={`${prefix}#doctors`} className={navLinkClass(false)}>
              Doctors
            </Link>
            <Link href={`${prefix}#specialties`} className={navLinkClass(false)}>
              Specialties
            </Link>
            <Link href="/book" className={navLinkClass(pathname === "/book")}>
              Book Visit
            </Link>
            <Link href="/track" className={navLinkClass(pathname === "/track")}>
              Track Booking
            </Link>
            <Link
              href="/assistant"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                pathname === "/assistant"
                  ? "bg-teal-50 text-teal-800"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
              }`}
            >
              <Bot className="h-3.5 w-3.5 text-teal-600" />
              AI Triage
            </Link>
            {user && user.role === "PATIENT" && (
              <Link
                href="/dashboard"
                className={navLinkClass(pathname === "/dashboard")}
              >
                My Bookings
              </Link>
            )}
            <Link href={`${prefix}#faq`} className={navLinkClass(false)}>
              FAQ
            </Link>
          </div>

          {/* Desktop auth actions */}
          <div className="hidden items-center gap-2.5 lg:flex">
            {user ? (
              <>
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    <ShieldCheck className="h-4 w-4 text-teal-400" />
                    Admin Console
                  </Link>
                )}
                {user.role === "DOCTOR" && (
                  <Link
                    href="/doctor"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
                  >
                    <Stethoscope className="h-4 w-4" />
                    Doctor Panel
                  </Link>
                )}
                {user.role === "PATIENT" && (
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-sm font-semibold text-teal-900 transition hover:bg-teal-100"
                  >
                    <Calendar className="h-4 w-4 text-teal-600" />
                    {user.fullname.split(" ")[0]}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" />
                  {loggingOut ? "Signing out..." : "Logout"}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition hover:bg-teal-700"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>

        {/* Mobile drawer */}
        {menuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-xl lg:hidden">
            <div className="flex flex-col gap-1.5">
              {[
                { href: `${prefix}#doctors`, label: "Find a Doctor" },
                { href: `${prefix}#specialties`, label: "Medical Specialties" },
                { href: "/book", label: "Book Appointment" },
                { href: "/track", label: "Track Booking Status" },
                { href: "/assistant", label: "AI Symptom Triage" },
                ...(user?.role === "PATIENT"
                  ? [{ href: "/dashboard", label: "My Bookings" }]
                  : []),
                { href: `${prefix}#faq`, label: "Help & FAQ" },
                { href: `${prefix}#contact`, label: "Contact Clinic" },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {item.label}
                </Link>
              ))}

              <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3">
                {user ? (
                  <>
                    {user.role === "ADMIN" && (
                      <Link
                        href="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="rounded-xl bg-slate-900 px-4 py-2.5 text-center text-sm font-semibold text-white"
                      >
                        Admin Console
                      </Link>
                    )}
                    {user.role === "DOCTOR" && (
                      <Link
                        href="/doctor"
                        onClick={() => setMenuOpen(false)}
                        className="rounded-xl bg-teal-700 px-4 py-2.5 text-center text-sm font-semibold text-white"
                      >
                        Doctor Panel
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700"
                    >
                      {loggingOut ? "Signing out..." : "Logout"}
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl border border-slate-300 px-4 py-2.5 text-center text-sm font-semibold text-slate-700"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl bg-teal-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
