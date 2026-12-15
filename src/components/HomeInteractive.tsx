"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe,
  Link2,
  Search,
  Send,
  ShieldCheck,
  Video,
} from "lucide-react";
import { getInitials } from "@/lib/security";

export interface PublicDoctor {
  id: string;
  fullname: string;
  specialty: string;
  availableDays: string;
  bio: string | null;
  channelMappings?: Array<{
    id: string;
    hospitalBranch: string;
    consultationFeeLkr: number;
    externalDoctorCode: string;
    provider: { name: string; channellingFeeLkr: number };
  }>;
}

export function DoctorDirectory({ doctors }: { doctors: PublicDoctor[] }) {
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("all");

  const specialties = useMemo(() => {
    const set = new Set(doctors.map((d) => d.specialty));
    return Array.from(set).sort();
  }, [doctors]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return doctors.filter((doc) => {
      const matchesSpecialty =
        specialty === "all" || doc.specialty === specialty;
      const matchesQuery =
        !q ||
        doc.fullname.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.availableDays.toLowerCase().includes(q) ||
        (doc.bio?.toLowerCase().includes(q) ?? false);
      return matchesSpecialty && matchesQuery;
    });
  }, [doctors, query, specialty]);

  return (
    <div className="space-y-6">
      {/* Search + Specialty filter pills */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by doctor name, specialty, symptom focus, or day..."
              aria-label="Search doctors"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pr-4 pl-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="text-xs font-semibold text-slate-500 sm:px-2">
            Showing <span className="text-teal-700">{filtered.length}</span> of{" "}
            {doctors.length} verified doctors
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSpecialty("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              specialty === "all"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            All Specialists
          </button>
          {specialties.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setSpecialty(item)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                specialty === item
                  ? "bg-teal-600 text-white shadow-xs"
                  : "bg-teal-50/70 text-teal-800 hover:bg-teal-100"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((doctor) => (
            <article
              key={doctor.id}
              className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs transition duration-200 hover:-translate-y-1 hover:border-teal-300 hover:shadow-lg hover:shadow-teal-900/5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-100 text-lg font-extrabold text-teal-800 ring-1 ring-teal-200/80">
                    {getInitials(doctor.fullname)}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                    <ShieldCheck className="h-3 w-3" />
                    SLMC Verified
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-teal-700">
                  {doctor.fullname}
                </h3>
                <p className="text-sm font-semibold text-teal-700">
                  {doctor.specialty}
                </p>

                {doctor.bio && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {doctor.bio}
                  </p>
                )}

                {doctor.channelMappings && doctor.channelMappings.length > 0 && (
                  <div className="mt-4 space-y-1.5 rounded-2xl border border-teal-100 bg-teal-50/50 p-3">
                    <p className="flex items-center gap-1 text-[11px] font-bold text-teal-800">
                      <Link2 className="h-3 w-3" />
                      {doctor.channelMappings[0].provider.name}
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-slate-600">
                      <Building2 className="h-3 w-3 shrink-0 text-teal-600" />
                      <span className="truncate">
                        {doctor.channelMappings[0].hospitalBranch}
                      </span>
                    </p>
                    <p className="font-mono text-[11px] font-bold text-slate-800">
                      LKR{" "}
                      {doctor.channelMappings[0].consultationFeeLkr.toLocaleString()}{" "}
                      <span className="font-sans font-normal text-slate-500">
                        + {doctor.channelMappings[0].provider.channellingFeeLkr}{" "}
                        channelling
                      </span>
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 space-y-2 border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  <Clock className="h-3.5 w-3.5 text-teal-600" />
                  <span>{doctor.availableDays}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Video className="h-3.5 w-3.5 text-teal-600" />
                  <span>Clinic &amp; Online Telehealth</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Globe className="h-3.5 w-3.5 text-teal-600" />
                  <span>English • Sinhala • Tamil</span>
                </div>

                <Link
                  href={`/book?doctorId=${encodeURIComponent(doctor.id)}`}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-600"
                >
                  <Calendar className="h-4 w-4" />
                  View Live Slots
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-slate-900">
            No specialists matched your search
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing the filter or search by another specialty.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSpecialty("all");
            }}
            className="mt-4 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}

const FAQ_ITEMS = [
  {
    q: "How does MediBridge AI prevent double bookings?",
    a: "Every appointment slot is locked atomically in PostgreSQL using a unique (doctor, date, time) reservation key. Occupied time slots appear disabled in real time, and if a patient cancels, the slot is released immediately.",
  },
  {
    q: "What Sri Lankan NIC formats are accepted?",
    a: "Both the legacy 9-digit format ending in V or X (e.g., 981234567V) and the modern 12-digit NIC format (e.g., 200112345678) are supported and normalized automatically.",
  },
  {
    q: "Can I check my appointment status without signing in?",
    a: "Yes. Visit the Track Booking page and enter your MB booking code along with your registered NIC number to view live confirmation progress privately.",
  },
  {
    q: "Is the AI Symptom Assistant a replacement for a doctor?",
    a: "No. Our server-verified AI assistant provides general pre-visit guidance, detects emergency red flags (directing urgent cases to 1990 Suwa Seriya immediately), and recommends the right clinic specialty — it does not diagnose conditions.",
  },
  {
    q: "How is my medical and personal information protected?",
    a: "MediBridge AI uses signed HTTP-only session cookies with instant revocation, bcrypt-12 password hashing, strict Origin/CSRF checks, rate limiting, role-isolated portals, Content Security Policy headers, and an immutable security audit trail.",
  },
];

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.q}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-teal-200"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
            >
              <span className="text-sm font-bold text-slate-900 sm:text-base">
                {item.q}
              </span>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-teal-600 transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-600">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ContactForm({
  defaultName = "",
  defaultEmail = "",
}: {
  defaultName?: string;
  defaultEmail?: string;
}) {
  const [fullname, setFullname] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<{
    type: "idle" | "submitting" | "success" | "error";
    text?: string;
  }>({ type: "idle" });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ type: "submitting" });

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullname, email, message }),
      });
      const data = (await res.json()) as { message?: string; error?: string };

      if (!res.ok) {
        setStatus({
          type: "error",
          text: data.error ?? "Unable to send your message.",
        });
        return;
      }

      setStatus({
        type: "success",
        text: data.message ?? "Your message has been sent.",
      });
      setMessage("");
    } catch {
      setStatus({
        type: "error",
        text: "Network error. Please try again.",
      });
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <h3 className="text-xl font-bold text-slate-900">Message Care Support</h3>
      <p className="mt-1 text-sm text-slate-500">
        Our Colombo care coordinators typically respond within 2 business hours.
      </p>

      {status.type === "success" && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{status.text}</span>
        </div>
      )}

      {status.type === "error" && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {status.text}
        </div>
      )}

      <div className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-name"
              className="block text-sm font-semibold text-slate-700"
            >
              Full Name
            </label>
            <input
              id="contact-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={fullname}
              onChange={(e) => setFullname(e.target.value)}
              placeholder="Your full name"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="block text-sm font-semibold text-slate-700"
            >
              Email Address
            </label>
            <input
              id="contact-email"
              type="email"
              required
              maxLength={190}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="contact-message"
            className="block text-sm font-semibold text-slate-700"
          >
            How can we help?
          </label>
          <textarea
            id="contact-message"
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share your question regarding appointments, telehealth, or clinic care..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={status.type === "submitting"}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {status.type === "submitting" ? "Sending..." : "Send Support Message"}
        </button>
      </div>
    </form>
  );
}
