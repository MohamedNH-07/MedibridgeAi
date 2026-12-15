import Link from "next/link";
import { Activity, Clock, Mail, MapPin, PhoneCall, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
                <Activity className="h-5 w-5" />
              </span>
              <span className="text-lg font-extrabold tracking-tight">
                MediBridge <span className="text-teal-400">AI</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              Sri Lanka&apos;s security-first digital healthcare network for
              instant specialist scheduling, AI clinical symptom triage, and
              connected clinic &amp; telehealth care.
            </p>
            <div className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-teal-300">
              <ShieldCheck className="h-4 w-4 text-teal-400" />
              Encrypted Sessions • Audit Logged
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-wider text-white uppercase">
              Patient Services
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/#doctors" className="transition hover:text-teal-400">
                  Find Verified Doctors
                </Link>
              </li>
              <li>
                <Link href="/book" className="transition hover:text-teal-400">
                  Book Appointment
                </Link>
              </li>
              <li>
                <Link href="/track" className="transition hover:text-teal-400">
                  Track Booking Status
                </Link>
              </li>
              <li>
                <Link href="/assistant" className="transition hover:text-teal-400">
                  24/7 AI Symptom Triage
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="transition hover:text-teal-400">
                  Patient Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-wider text-white uppercase">
              Clinicians &amp; Admin
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/doctor/login" className="transition hover:text-teal-400">
                  Doctor Portal Login
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="transition hover:text-teal-400">
                  Admin Console Login
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition hover:text-teal-400">
                  Patient Help &amp; FAQ
                </Link>
              </li>
              <li>
                <Link href="/#contact" className="transition hover:text-teal-400">
                  Support &amp; Inquiries
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-wider text-white uppercase">
              Colombo Care Center
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                <span>No. 42, Galle Road, Colombo 03, Sri Lanka</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-teal-400" />
                <span>Mon–Sun: 08:30 AM – 07:30 PM</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-teal-400" />
                <span>support@medibridgeai.com</span>
              </li>
              <li className="flex items-center gap-2.5">
                <PhoneCall className="h-4 w-4 shrink-0 text-rose-400" />
                <span className="text-slate-200">
                  Emergency: <strong className="text-rose-400">1990</strong>{" "}
                  (Suwa Seriya)
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} MediBridge AI Healthcare Network. All rights reserved.</p>
          <p>
            AI Symptom Triage provides general health guidance only — never a
            substitute for emergency medical care.
          </p>
        </div>
      </div>
    </footer>
  );
}
