"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, XCircle } from "lucide-react";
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
  doctor: {
    fullname: string;
    specialty: string;
  };
}

export function PatientBookingsClient({
  initialAppointments,
}: {
  initialAppointments: PatientAppointmentItem[];
}) {
  const router = useRouter();
  const [appointments, setAppointments] = useState(initialAppointments);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <Calendar className="mx-auto h-10 w-10 text-teal-600" />
        <h3 className="mt-3 text-lg font-bold text-slate-900">
          No bookings yet
        </h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          Reserve a doctor appointment and track its booking code, status, and
          schedule right here.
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
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      {appointments.map((apt) => {
        const canCancel =
          apt.status === "PENDING_CONFIRMATION" || apt.status === "CONFIRMED";

        return (
          <article
            key={apt.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-teal-700">
                  {apt.bookingCode}
                </span>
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
              </div>
            </div>

            {canCancel && (
              <button
                type="button"
                disabled={busyId === apt.id}
                onClick={() => void handleCancel(apt.id)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
              >
                <XCircle className="h-3.5 w-3.5" />
                {busyId === apt.id ? "Cancelling..." : "Cancel"}
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}
