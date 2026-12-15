"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  APPOINTMENT_STATUSES,
  APPOINTMENT_STATUS_LABELS,
  VISIT_TYPE_LABELS,
  type VisitTypeValue,
} from "@/lib/validation";
import { formatBookingDateTime } from "@/lib/http";
import { AppointmentStatusBadge } from "@/components/StatusBadge";

export interface DoctorAppointmentRow {
  id: string;
  bookingCode: string;
  patientName: string;
  email: string;
  phone: string;
  nic: string;
  appointmentDate: string;
  appointmentTime: string;
  visitType: string;
  reason: string;
  status: string;
}

export function DoctorAppointmentsClient({
  initialAppointments,
}: {
  initialAppointments: DoctorAppointmentRow[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialAppointments);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function updateStatus(id: string, status: string) {
    setSavingId(id);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/doctor/appointments/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({
          type: "error",
          text: data.error ?? "Status update failed.",
        });
        return;
      }

      setRows((prev) =>
        prev.map((row) => (row.id === id ? { ...row, status } : row))
      );
      setNotice({ type: "success", text: "Appointment status updated." });
      router.refresh();
    } catch {
      setNotice({ type: "error", text: "Network error updating status." });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {notice && (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            notice.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3.5">Booking</th>
                <th className="px-5 py-3.5">Patient</th>
                <th className="px-5 py-3.5">Schedule</th>
                <th className="px-5 py-3.5">Reason</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length > 0 ? (
                rows.map((apt) => (
                  <tr key={apt.id} className="align-top hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <p className="font-mono text-xs font-bold text-teal-700">
                        {apt.bookingCode}
                      </p>
                      <div className="mt-1.5">
                        <AppointmentStatusBadge status={apt.status} />
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {apt.patientName}
                      </p>
                      <p className="text-xs text-slate-500">{apt.email}</p>
                      <p className="text-xs text-slate-500">{apt.phone}</p>
                      <p className="mt-0.5 font-mono text-xs text-slate-600">
                        NIC: {apt.nic}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {formatBookingDateTime(
                          apt.appointmentDate,
                          apt.appointmentTime
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {VISIT_TYPE_LABELS[apt.visitType as VisitTypeValue] ??
                          apt.visitType}
                      </p>
                    </td>
                    <td className="max-w-xs px-5 py-4 text-slate-600">
                      {apt.reason}
                    </td>
                    <td className="px-5 py-4">
                      <select
                        aria-label={`Update status for ${apt.bookingCode}`}
                        value={apt.status}
                        disabled={savingId === apt.id}
                        onChange={(e) => void updateStatus(apt.id, e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none disabled:opacity-60"
                      >
                        {APPOINTMENT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {APPOINTMENT_STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-slate-500"
                  >
                    No appointments assigned yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
