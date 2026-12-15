"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCheck, Search, X } from "lucide-react";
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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const matchStatus = statusFilter === "ALL" || r.status === statusFilter;
      const matchQuery =
        !q ||
        r.patientName.toLowerCase().includes(q) ||
        r.bookingCode.toLowerCase().includes(q) ||
        r.nic.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [rows, search, statusFilter]);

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
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient name, NIC, booking code, or reason..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-10 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter assigned bookings"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700"
        >
          <option value="ALL">All statuses ({rows.length})</option>
          {APPOINTMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {APPOINTMENT_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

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
                <th className="px-5 py-3.5">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length > 0 ? (
                filtered.map((apt) => (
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
                    <td className="space-y-2 px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {apt.status === "PENDING_CONFIRMATION" && (
                          <button
                            type="button"
                            disabled={savingId === apt.id}
                            onClick={() => void updateStatus(apt.id, "CONFIRMED")}
                            className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                          >
                            <Check className="h-3 w-3" />
                            Confirm
                          </button>
                        )}
                        {apt.status === "CONFIRMED" && (
                          <button
                            type="button"
                            disabled={savingId === apt.id}
                            onClick={() => void updateStatus(apt.id, "COMPLETED")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <CheckCheck className="h-3 w-3" />
                            Complete
                          </button>
                        )}
                        {apt.status !== "CANCELLED" &&
                          apt.status !== "COMPLETED" && (
                            <button
                              type="button"
                              disabled={savingId === apt.id}
                              onClick={() =>
                                void updateStatus(apt.id, "CANCELLED")
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                            >
                              <X className="h-3 w-3" />
                              Cancel
                            </button>
                          )}
                      </div>
                      <select
                        aria-label={`Update status for ${apt.bookingCode}`}
                        value={apt.status}
                        disabled={savingId === apt.id}
                        onChange={(e) =>
                          void updateStatus(apt.id, e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none disabled:opacity-60"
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
                    No matching appointments found.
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
