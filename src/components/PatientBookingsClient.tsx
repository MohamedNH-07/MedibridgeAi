"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Check,
  Copy,
  Printer,
  SearchCheck,
  XCircle,
} from "lucide-react";
import { AppointmentStatusBadge } from "@/components/StatusBadge";
import { VISIT_TYPE_LABELS, type VisitTypeValue } from "@/lib/validation";
import { formatBookingDateTime } from "@/lib/http";

export interface PatientAppointmentItem {
  id: string;
  bookingCode: string;
  nic: string;
  appointmentDate: string;
  appointmentTime: string;
  visitType: string;
  reason: string;
  status: string;
  channelSource?: string;
  hospitalBranch?: string | null;
  externalChannelRef?: string | null;
  channelProvider?: { name: string } | null;
  doctor: {
    fullname: string;
    specialty: string;
  };
}

type FilterTab = "ACTIVE" | "HISTORY" | "ALL";

export function PatientBookingsClient({
  initialAppointments,
}: {
  initialAppointments: PatientAppointmentItem[];
}) {
  const router = useRouter();
  const [appointments, setAppointments] = useState(initialAppointments);
  const [filter, setFilter] = useState<FilterTab>("ALL");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibleAppointments = useMemo(() => {
    if (filter === "ACTIVE") {
      return appointments.filter(
        (a) =>
          a.status === "PENDING_CONFIRMATION" || a.status === "CONFIRMED"
      );
    }
    if (filter === "HISTORY") {
      return appointments.filter(
        (a) => a.status === "COMPLETED" || a.status === "CANCELLED"
      );
    }
    return appointments;
  }, [appointments, filter]);

  async function copyBookingCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // Clipboard unavailable
    }
  }

  async function handleCancel(id: string) {
    setError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/appointments/${encodeURIComponent(id)}`, {
        method: "PATCH",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not cancel appointment.");
        return;
      }

      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: "CANCELLED" } : a))
      );
      router.refresh();
    } catch {
      setError("Network error while cancelling booking.");
    } finally {
      setBusyId(null);
    }
  }

  if (appointments.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <Calendar className="mx-auto h-10 w-10 text-teal-600" />
        <h3 className="mt-3 text-lg font-bold text-slate-900">
          No bookings yet
        </h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          Reserve a live doctor slot and track your confirmation code, schedule,
          and visit notes right here.
        </p>
        <Link
          href="/book"
          className="mt-5 inline-flex rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
        >
          Book Your First Appointment
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {(
            [
              { id: "ALL", label: `All (${appointments.length})` },
              {
                id: "ACTIVE",
                label: `Active (${appointments.filter((a) => a.status === "PENDING_CONFIRMATION" || a.status === "CONFIRMED").length})`,
              },
              {
                id: "HISTORY",
                label: `Past & Cancelled (${appointments.filter((a) => a.status === "COMPLETED" || a.status === "CANCELLED").length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Printer className="h-3.5 w-3.5" />
          Print Summary
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      {visibleAppointments.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No appointments in this category.
        </div>
      ) : (
        visibleAppointments.map((apt) => {
          const canCancel =
            apt.status === "PENDING_CONFIRMATION" || apt.status === "CONFIRMED";

          return (
            <article
              key={apt.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-200 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copyBookingCode(apt.bookingCode)}
                    title="Copy booking code"
                    className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 font-mono text-xs font-bold text-teal-800 hover:bg-teal-100"
                  >
                    {apt.bookingCode}
                    {copiedCode === apt.bookingCode ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3 text-teal-600" />
                    )}
                  </button>
                  <AppointmentStatusBadge status={apt.status} />
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {VISIT_TYPE_LABELS[apt.visitType as VisitTypeValue] ??
                      apt.visitType}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">
                  {apt.doctor.fullname}{" "}
                  <span className="font-normal text-slate-500">
                    — {apt.doctor.specialty}
                  </span>
                </h3>

                <p className="text-sm text-slate-600">{apt.reason}</p>

                <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-slate-500">
                  <span>
                    <strong className="text-slate-700">When:</strong>{" "}
                    {formatBookingDateTime(
                      apt.appointmentDate,
                      apt.appointmentTime
                    )}
                  </span>
                  <span>
                    <strong className="text-slate-700">NIC:</strong> {apt.nic}
                  </span>
                  {apt.channelProvider?.name && (
                    <span>
                      <strong className="text-teal-700">Channel:</strong>{" "}
                      {apt.channelProvider.name}
                      {apt.hospitalBranch ? ` (${apt.hospitalBranch})` : ""}
                    </span>
                  )}
                  {apt.externalChannelRef && (
                    <span className="font-mono text-teal-800">
                      Ref: {apt.externalChannelRef}
                    </span>
                  )}
                </div>
              </div>

              <div className="no-print flex shrink-0 flex-wrap items-center gap-2">
                <Link
                  href={`/track?code=${encodeURIComponent(apt.bookingCode)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-teal-500 hover:text-teal-700"
                >
                  <SearchCheck className="h-3.5 w-3.5" />
                  Pass
                </Link>
                {canCancel && (
                  <button
                    type="button"
                    disabled={busyId === apt.id}
                    onClick={() => void handleCancel(apt.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    {busyId === apt.id ? "Cancelling..." : "Cancel"}
                  </button>
                )}
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
