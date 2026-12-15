"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Search,
  ShieldCheck,
  Stethoscope,
  XCircle,
} from "lucide-react";
import { AppointmentStatusBadge } from "@/components/StatusBadge";
import { VISIT_TYPE_LABELS, type VisitTypeValue } from "@/lib/validation";
import { formatBookingDateTime } from "@/lib/http";

interface TrackedAppointment {
  bookingCode: string;
  patientName: string;
  appointmentDate: string;
  appointmentTime: string;
  visitType: string;
  status: string;
  channelSource?: string;
  hospitalBranch?: string | null;
  externalChannelRef?: string | null;
  channelProvider?: { name: string; portalUrl: string } | null;
  doctor: {
    fullname: string;
    specialty: string;
    availableDays: string;
  };
}

const STEPS = [
  { key: "PENDING_CONFIRMATION", label: "Request Received" },
  { key: "CONFIRMED", label: "Doctor Confirmed" },
  { key: "COMPLETED", label: "Visit Completed" },
] as const;

export function TrackBookingClient({
  initialCode = "",
}: {
  initialCode?: string;
}) {
  const [bookingCode, setBookingCode] = useState(initialCode);
  const [nic, setNic] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedAppointment | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch("/api/appointments/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingCode, nic }),
      });
      const data = (await res.json()) as {
        appointment?: TrackedAppointment;
        error?: string;
      };

      if (!res.ok || !data.appointment) {
        setError(data.error ?? "Booking not found.");
        return;
      }

      setResult(data.appointment);
    } catch {
      setError("Network error while looking up booking.");
    } finally {
      setLoading(false);
    }
  }

  const activeStepIndex =
    result?.status === "COMPLETED"
      ? 2
      : result?.status === "CONFIRMED"
        ? 1
        : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800">
          <ShieldCheck className="h-3.5 w-3.5" />
          NIC-Verified Lookup
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Track Your Appointment Status
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
          Enter your booking code and the Sri Lankan NIC used during
          registration to check real-time confirmation status without signing
          in.
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="track-code"
              className="block text-sm font-semibold text-slate-700"
            >
              Booking Code
            </label>
            <input
              id="track-code"
              type="text"
              required
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
              placeholder="MB-261215-4821"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 font-mono text-sm uppercase focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="track-nic"
              className="block text-sm font-semibold text-slate-700"
            >
              Sri Lankan NIC Number
            </label>
            <input
              id="track-nic"
              type="text"
              required
              value={nic}
              onChange={(e) => setNic(e.target.value.toUpperCase())}
              placeholder="200112345678 or 981234567V"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 font-mono text-sm uppercase focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
        >
          <Search className="h-4 w-4" />
          {loading ? "Checking status..." : "Check Appointment Status"}
        </button>
      </form>

      {result && (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-900 px-6 py-5 text-white">
            <div>
              <p className="text-xs font-semibold tracking-wider text-teal-300 uppercase">
                Booking Reference
              </p>
              <p className="mt-0.5 font-mono text-xl font-bold">
                {result.bookingCode}
              </p>
            </div>
            <AppointmentStatusBadge status={result.status} />
          </div>

          <div className="p-6 sm:p-8">
            {result.status === "CANCELLED" ? (
              <div className="mb-6 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
                <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                <span>
                  This appointment has been cancelled and the time slot has been
                  released. You can book a new slot anytime.
                </span>
              </div>
            ) : (
              <ol className="mb-8 grid gap-3 sm:grid-cols-3">
                {STEPS.map((step, idx) => {
                  const completed = idx <= activeStepIndex;
                  return (
                    <li
                      key={step.key}
                      className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-xs font-semibold ${
                        completed
                          ? "border-teal-200 bg-teal-50 text-teal-900"
                          : "border-slate-200 bg-slate-50 text-slate-400"
                      }`}
                    >
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          completed ? "text-teal-600" : "text-slate-300"
                        }`}
                      />
                      <span>{step.label}</span>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase">
                  <Stethoscope className="h-3.5 w-3.5 text-teal-600" />
                  Doctor
                </p>
                <p className="mt-1 font-bold text-slate-900">
                  {result.doctor.fullname}
                </p>
                <p className="text-xs font-medium text-teal-700">
                  {result.doctor.specialty}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase">
                  <Clock className="h-3.5 w-3.5 text-teal-600" />
                  Appointment Time
                </p>
                <p className="mt-1 font-bold text-slate-900">
                  {formatBookingDateTime(
                    result.appointmentDate,
                    result.appointmentTime
                  )}
                </p>
                <p className="text-xs text-slate-600">
                  {VISIT_TYPE_LABELS[result.visitType as VisitTypeValue] ??
                    result.visitType}
                </p>
              </div>
            </div>

            {(result.channelProvider || result.hospitalBranch || result.externalChannelRef) && (
              <div className="mt-4 rounded-2xl border border-teal-100 bg-teal-50/50 p-4 text-xs text-slate-700">
                <p className="font-bold text-teal-900">
                  Channel: {result.channelProvider?.name ?? result.channelSource}
                </p>
                {result.hospitalBranch && (
                  <p className="mt-0.5">Hospital: {result.hospitalBranch}</p>
                )}
                {result.externalChannelRef && (
                  <p className="mt-0.5 font-mono font-bold text-teal-800">
                    eChannelling Reference: {result.externalChannelRef}
                  </p>
                )}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 text-sm">
              <span className="text-slate-600">
                Patient: <strong className="text-slate-900">{result.patientName}</strong>
              </span>
              <Link
                href="/book"
                className="inline-flex items-center gap-1.5 font-semibold text-teal-700 hover:underline"
              >
                <CalendarCheck className="h-4 w-4" />
                Book Another Visit
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
