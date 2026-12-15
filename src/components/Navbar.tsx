"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Calendar,
  LogOut,
  Menu,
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
    `text-sm font-medium transition-colors ${
      active
        ? "text-teal-700"
        : "text-slate-600 hover:text-teal-700"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <nav
        className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8"
        aria-label="Primary navigation"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
            <Activity className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">
            MediBridge <span className="text-teal-600">AI</span>
          </span>
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-6 lg:flex">
          <Link href={`${prefix}#home`} className={navLinkClass(isHome)}>
            Home
          </Link>
          <Link href={`${prefix}#services`} className={navLinkClass(false)}>
            Services
          </Link>
          <Link href={`${prefix}#doctors`} className={navLinkClass(false)}>
            Doctors
          </Link>
          <Link
            href="/book"
            className={navLinkClass(pathname === "/book")}
          >
            Book Appointment
          </Link>
          {user && user.role === "PATIENT" && (
            <Link
              href="/dashboard"
              className={navLinkClass(pathname === "/dashboard")}
            >
              My Bookings
            </Link>
          )}
          <Link
            href="/assistant"
            className={navLinkClass(pathname === "/assistant")}
          >
            AI Assistant
          </Link>
          <Link href={`${prefix}#contact`} className={navLinkClass(false)}>
            Contact
          </Link>
        </div>

        {/* Desktop auth actions */}
        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Panel
                </Link>
              )}
              {user.role === "DOCTOR" && (
                <Link
                  href="/doctor"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
                >
                  <Stethoscope className="h-4 w-4" />
                  Doctor Panel
                </Link>
              )}
              {user.role === "PATIENT" && (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-sm font-semibold text-teal-800 transition hover:bg-teal-100"
                >
                  <Calendar className="h-4 w-4" />
                  {user.fullname.split(" ")[0]}
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" />
                {loggingOut ? "Signing out..." : "Logout"}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-teal-600 hover:text-teal-700"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
          <div className="flex flex-col gap-3">
            <Link
              href={`${prefix}#home`}
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Home
            </Link>
            <Link
              href={`${prefix}#services`}
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Services
            </Link>
            <Link
              href={`${prefix}#doctors`}
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Doctors
            </Link>
            <Link
              href="/book"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Book Appointment
            </Link>
            {user?.role === "PATIENT" && (
              <Link
                href="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                My Bookings
              </Link>
            )}
            <Link
              href="/assistant"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              AI Assistant
            </Link>
            <Link
              href={`${prefix}#contact`}
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Contact
            </Link>

            <div className="mt-2 flex flex-col gap-2 border-t border-slate-200 pt-3">
              {user ? (
                <>
                  {user.role === "ADMIN" && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-lg bg-slate-900 px-4 py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Admin Panel
                    </Link>
                  )}
                  {user.role === "DOCTOR" && (
                    <Link
                      href="/doctor"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-lg bg-teal-700 px-4 py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Doctor Panel
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700"
                  >
                    {loggingOut ? "Signing out..." : "Logout"}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2.5 text-center text-sm font-semibold text-slate-700"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg bg-teal-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
