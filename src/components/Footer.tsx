import Link from "next/link";
import { Activity, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white">
                <Activity className="h-4 w-4" />
              </span>
              <span className="text-lg font-bold tracking-tight">
                MediBridge <span className="text-teal-400">AI</span>
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              Secure digital healthcare platform for Sri Lanka — connecting
              patients with verified clinicians, conflict-free appointment
              scheduling, and AI-guided symptom intake.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-800/60 px-3 py-1.5 text-xs text-teal-300">
              <ShieldCheck className="h-4 w-4" />
              Encrypted Sessions • CSRF Protected • Role-Isolated Access
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold tracking-wider text-white uppercase">
              Patient Care
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <Link href="/#services" className="hover:text-teal-400">
                  Clinical Services
                </Link>
              </li>
              <li>
                <Link href="/#doctors" className="hover:text-teal-400">
                  Find a Doctor
                </Link>
              </li>
              <li>
                <Link href="/book" className="hover:text-teal-400">
                  Book Appointment
                </Link>
              </li>
              <li>
                <Link href="/assistant" className="hover:text-teal-400">
                  AI Symptom Assistant
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-teal-400">
                  My Bookings
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold tracking-wider text-white uppercase">
              Staff &amp; Contact
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <Link href="/doctor/login" className="hover:text-teal-400">
                  Doctor Portal Login
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="hover:text-teal-400">
                  Admin Console Login
                </Link>
              </li>
              <li className="pt-2 text-slate-400">support@medibridgeai.com</li>
              <li className="text-slate-400">+94 77 123 4567</li>
              <li className="text-slate-400">Colombo, Sri Lanka</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} MediBridge AI. All rights reserved.</p>
          <p>
            Emergency? Call <strong className="text-rose-400">1990</strong>{" "}
            (Suwa Seriya) or visit the nearest hospital immediately.
          </p>
        </div>
      </div>
    </footer>
  );
}
