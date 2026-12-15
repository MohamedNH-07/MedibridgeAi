"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, Clock, Search, Send } from "lucide-react";
import { getInitials } from "@/lib/security";

export interface PublicDoctor {
  id: string;
  fullname: string;
  specialty: string;
  availableDays: string;
  bio: string | null;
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
    <div>
      <div className="mb-8 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search doctors by name, specialty, or clinic days..."
            aria-label="Search doctors"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          aria-label="Filter by specialty"
          className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-600 focus:bg-white focus:outline-none sm:w-56"
        >
          <option value="all">All specialties ({doctors.length})</option>
          {specialties.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((doctor) => (
            <article
              key={doctor.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
            >
              <div>
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-base font-bold text-teal-700 ring-1 ring-teal-200">
                    {getInitials(doctor.fullname)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {doctor.fullname}
                    </h3>
                    <p className="text-sm font-medium text-teal-700">
                      {doctor.specialty}
                    </p>
                  </div>
                </div>

                {doctor.bio && (
                  <p className="mt-4 text-sm leading-relaxed text-slate-600">
                    {doctor.bio}
                  </p>
                )}
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-teal-600" />
                  <span>{doctor.availableDays}</span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-teal-600" />
                  <span>Clinic &amp; online visits</span>
                </div>
                <Link
                  href={`/book?doctorId=${encodeURIComponent(doctor.id)}`}
                  className="mt-4 block w-full rounded-xl bg-teal-600 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-teal-700"
                >
                  Book Appointment
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-semibold text-slate-800">
            No doctors match your search
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing the filter or searching another specialty.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSpecialty("all");
            }}
            className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      )}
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
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <h3 className="text-lg font-bold text-slate-900">Send us a message</h3>
      <p className="mt-1 text-sm text-slate-500">
        Clinic support responds within one business day.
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
        <div>
          <label
            htmlFor="contact-name"
            className="block text-sm font-medium text-slate-700"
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
            className="block text-sm font-medium text-slate-700"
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

        <div>
          <label
            htmlFor="contact-message"
            className="block text-sm font-medium text-slate-700"
          >
            Message
          </label>
          <textarea
            id="contact-message"
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="How can our clinic team help?"
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={status.type === "submitting"}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {status.type === "submitting" ? "Sending..." : "Send Message"}
        </button>
      </div>
    </form>
  );
}
