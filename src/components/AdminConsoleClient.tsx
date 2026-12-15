"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  Calendar,
  Download,
  KeyRound,
  LayoutDashboard,
  Link2,
  Mail,
  Plus,
  Search,
  Shield,
  Stethoscope,
  Users,
} from "lucide-react";
import {
  AdminEChannellingPanel,
  type AdminChannelMapping,
  type AdminChannelProvider,
} from "@/components/AdminEChannellingPanel";
import {
  APPOINTMENT_STATUSES,
  APPOINTMENT_STATUS_LABELS,
  VISIT_TYPE_LABELS,
  type VisitTypeValue,
} from "@/lib/validation";
import { formatBookingDateTime, formatTimestamp } from "@/lib/http";
import { AppointmentStatusBadge, UrgencyBadge } from "@/components/StatusBadge";

type TabId =
  | "overview"
  | "appointments"
  | "echannelling"
  | "doctors"
  | "users"
  | "messages"
  | "assistant"
  | "audit";

export interface AdminConsoleData {
  adminName: string;
  adminEmail: string;
  appointments: Array<{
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
    channelSource: string;
    channelProviderName: string | null;
    hospitalBranch: string | null;
    externalChannelRef: string | null;
    channelSyncStatus: string;
    createdAt: string;
    doctor: { fullname: string; specialty: string };
  }>;
  doctors: Array<{
    id: string;
    fullname: string;
    email: string;
    phone: string;
    specialty: string;
    availableDays: string;
    isActive: boolean;
    appointmentCount: number;
  }>;
  users: Array<{
    id: string;
    fullname: string;
    email: string;
    phone: string;
    role: string;
    createdAt: string;
    appointmentCount: number;
  }>;
  messages: Array<{
    id: string;
    fullname: string;
    email: string;
    message: string;
    isRead: boolean;
    createdAt: string;
  }>;
  assistantLogs: Array<{
    id: string;
    userName: string | null;
    userEmail: string | null;
    sessionToken: string;
    userMessage: string;
    botReply: string;
    urgency: string;
    recommendedSpecialty: string | null;
    engine: string;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    actorRole: string;
    actorEmail: string | null;
    action: string;
    targetType: string | null;
    ipAddress: string | null;
    createdAt: string;
  }>;
  channelProviders: AdminChannelProvider[];
  channelMappings: AdminChannelMapping[];
}

export function AdminConsoleClient({ data }: { data: AdminConsoleData }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("overview");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [aptSearch, setAptSearch] = useState<string>("");
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Create Doctor Form State
  const [docForm, setDocForm] = useState({
    fullname: "",
    specialty: "",
    email: "",
    phone: "",
    availableDays: "",
    password: "",
  });
  const [creatingDoc, setCreatingDoc] = useState(false);
  const [resetPasswords, setResetPasswords] = useState<Record<string, string>>(
    {}
  );
  const [channelRefDrafts, setChannelRefDrafts] = useState<
    Record<string, string>
  >({});

  async function saveChannelRef(id: string) {
    const refVal = (channelRefDrafts[id] ?? "").trim();
    setNotice(null);
    const res = await fetch(
      `/api/admin/appointments/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          externalChannelRef: refVal,
          channelSyncStatus: refVal ? "SYNCED" : "LOCAL_ONLY",
        }),
      }
    );
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      setNotice({
        type: "error",
        text: body.error ?? "Failed to save eChannelling reference.",
      });
      return;
    }
    setNotice({
      type: "success",
      text: "eChannelling reference synced to appointment.",
    });
    router.refresh();
  }

  const unreadCount = data.messages.filter((m) => !m.isRead).length;
  const pendingCount = data.appointments.filter(
    (a) => a.status === "PENDING_CONFIRMATION"
  ).length;
  const filteredAppointments = data.appointments.filter((a) => {
    const matchesStatus = statusFilter === "ALL" || a.status === statusFilter;
    const q = aptSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      a.bookingCode.toLowerCase().includes(q) ||
      a.patientName.toLowerCase().includes(q) ||
      a.nic.toLowerCase().includes(q) ||
      a.doctor.fullname.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  function exportAppointmentsCsv() {
    // Prefix spreadsheet formula characters to prevent CSV injection
    const csvCell = (val: string) => {
      const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = [
      "Booking Code",
      "Patient",
      "NIC",
      "Email",
      "Phone",
      "Doctor",
      "Specialty",
      "Date",
      "Time",
      "Visit Type",
      "Status",
    ];
    const lines = [
      header.map(csvCell).join(","),
      ...filteredAppointments.map((a) =>
        [
          a.bookingCode,
          a.patientName,
          a.nic,
          a.email,
          a.phone,
          a.doctor.fullname,
          a.doctor.specialty,
          a.appointmentDate,
          a.appointmentTime,
          a.visitType,
          a.status,
        ]
          .map(csvCell)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `medibridge-appointments-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function updateAppointmentStatus(id: string, status: string) {
    setNotice(null);
    const res = await fetch(
      `/api/admin/appointments/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }
    );
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      setNotice({
        type: "error",
        text: body.error ?? "Failed to update appointment.",
      });
      return;
    }
    setNotice({ type: "success", text: "Appointment status updated." });
    router.refresh();
  }

  async function createDoctor(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setCreatingDoc(true);
    try {
      const res = await fetch("/api/admin/doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(docForm),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({
          type: "error",
          text: body.error ?? "Could not create doctor.",
        });
        return;
      }
      setDocForm({
        fullname: "",
        specialty: "",
        email: "",
        phone: "",
        availableDays: "",
        password: "",
      });
      setNotice({ type: "success", text: "Doctor account created." });
      router.refresh();
    } finally {
      setCreatingDoc(false);
    }
  }

  async function toggleDoctorStatus(id: string, isActive: boolean) {
    setNotice(null);
    const res = await fetch(`/api/admin/doctors/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "status", isActive }),
    });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      setNotice({
        type: "error",
        text: body.error ?? "Could not update doctor status.",
      });
      return;
    }
    setNotice({
      type: "success",
      text: isActive
        ? "Doctor enabled for public booking."
        : "Doctor deactivated and active sessions revoked.",
    });
    router.refresh();
  }

  async function resetDoctorPassword(id: string) {
    const pwd = resetPasswords[id]?.trim() ?? "";
    if (!pwd) return;
    setNotice(null);
    const res = await fetch(`/api/admin/doctors/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "password", password: pwd }),
    });
    const body = (await res.json()) as { error?: string; message?: string };
    if (!res.ok) {
      setNotice({
        type: "error",
        text: body.error ?? "Could not reset password.",
      });
      return;
    }
    setResetPasswords((prev) => ({ ...prev, [id]: "" }));
    setNotice({
      type: "success",
      text: body.message ?? "Doctor password updated.",
    });
    router.refresh();
  }

  async function toggleMessageRead(id: string, isRead: boolean) {
    setNotice(null);
    const res = await fetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isRead }),
    });
    if (!res.ok) {
      setNotice({ type: "error", text: "Could not update message." });
      return;
    }
    setNotice({ type: "success", text: "Message status updated." });
    router.refresh();
  }

  const navItems: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "appointments", label: "Appointments", icon: Calendar, badge: pendingCount },
    {
      id: "echannelling",
      label: "eChannelling SL",
      icon: Link2,
      badge: data.channelProviders.filter((p) => p.isEnabled).length,
    },
    { id: "doctors", label: "Doctors", icon: Stethoscope },
    { id: "users", label: "Users", icon: Users },
    { id: "messages", label: "Messages", icon: Mail, badge: unreadCount },
    { id: "assistant", label: "AI Logs", icon: Bot },
    { id: "audit", label: "Security Audit", icon: Shield },
  ];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      {/* Sidebar */}
      <aside className="w-full shrink-0 lg:w-64">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              Admin Console
            </p>
            <p className="mt-1 truncate text-sm font-bold text-slate-900">
              {data.adminName}
            </p>
            <p className="truncate text-xs text-slate-500">{data.adminEmail}</p>
          </div>

          <nav
            className="mt-3 flex flex-wrap gap-1.5 lg:flex-col"
            aria-label="Admin sections"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                        active
                          ? "bg-teal-500 text-white"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <section className="min-w-0 flex-1 space-y-6">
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

        {/* OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Appointments
                </p>
                <p className="mt-1 text-3xl font-extrabold text-slate-900">
                  {data.appointments.length}
                </p>
                <p className="mt-1 text-xs text-amber-600">
                  {pendingCount} pending review
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Doctors
                </p>
                <p className="mt-1 text-3xl font-extrabold text-teal-700">
                  {data.doctors.length}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {data.doctors.filter((d) => d.isActive).length} active
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Registered Users
                </p>
                <p className="mt-1 text-3xl font-extrabold text-slate-900">
                  {data.users.length}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Unread Messages
                </p>
                <p className="mt-1 text-3xl font-extrabold text-rose-600">
                  {unreadCount}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">
                Latest Appointment Requests
              </h2>
              <div className="mt-4 divide-y divide-slate-100">
                {data.appointments.slice(0, 5).map((apt) => (
                  <div
                    key={apt.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {apt.patientName}{" "}
                        <span className="font-mono text-xs text-teal-700">
                          ({apt.bookingCode})
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {apt.doctor.fullname} •{" "}
                        {formatBookingDateTime(
                          apt.appointmentDate,
                          apt.appointmentTime
                        )}
                      </p>
                    </div>
                    <AppointmentStatusBadge status={apt.status} />
                  </div>
                ))}
                {data.appointments.length === 0 && (
                  <p className="py-6 text-center text-sm text-slate-500">
                    No appointments booked yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* APPOINTMENTS */}
        {tab === "appointments" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-900">
                All Appointments ({filteredAppointments.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={aptSearch}
                    onChange={(e) => setAptSearch(e.target.value)}
                    placeholder="Search code, patient, NIC..."
                    className="w-52 rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-8 text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter appointments by status"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                >
                  <option value="ALL">All statuses</option>
                  {APPOINTMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {APPOINTMENT_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={exportAppointmentsCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-3">Booking</th>
                      <th className="px-4 py-3">Patient</th>
                      <th className="px-4 py-3">Doctor</th>
                      <th className="px-4 py-3">Channel &amp; Ref</th>
                      <th className="px-4 py-3">Schedule</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAppointments.map((apt) => (
                      <tr key={apt.id} className="align-top">
                        <td className="px-4 py-3.5">
                          <p className="font-mono text-xs font-bold text-teal-700">
                            {apt.bookingCode}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            NIC: {apt.nic}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {apt.patientName}
                          </p>
                          <p className="text-xs text-slate-500">{apt.email}</p>
                          <p className="text-xs text-slate-500">{apt.phone}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {apt.doctor.fullname}
                          </p>
                          <p className="text-xs text-teal-700">
                            {apt.doctor.specialty}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              apt.channelSource === "DIRECT"
                                ? "bg-slate-100 text-slate-600"
                                : "bg-teal-50 text-teal-800"
                            }`}
                          >
                            {apt.channelProviderName ?? apt.channelSource}
                          </span>
                          {apt.hospitalBranch && (
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {apt.hospitalBranch}
                            </p>
                          )}
                          <div className="mt-1.5 flex items-center gap-1">
                            <input
                              type="text"
                              placeholder="ECH Ref #"
                              value={
                                channelRefDrafts[apt.id] ??
                                apt.externalChannelRef ??
                                ""
                              }
                              onChange={(e) =>
                                setChannelRefDrafts((p) => ({
                                  ...p,
                                  [apt.id]: e.target.value,
                                }))
                              }
                              className="w-24 rounded border border-slate-300 px-1.5 py-1 font-mono text-[11px]"
                            />
                            <button
                              type="button"
                              onClick={() => void saveChannelRef(apt.id)}
                              className="rounded bg-slate-900 px-2 py-1 text-[10px] font-semibold text-white hover:bg-slate-700"
                            >
                              Sync
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-slate-900">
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
                        <td className="px-4 py-3.5">
                          <select
                            aria-label={`Status for ${apt.bookingCode}`}
                            value={apt.status}
                            onChange={(e) =>
                              void updateAppointmentStatus(
                                apt.id,
                                e.target.value
                              )
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                          >
                            {APPOINTMENT_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {APPOINTMENT_STATUS_LABELS[s]}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                    {filteredAppointments.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-8 text-center text-slate-500"
                        >
                          No matching appointments.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ECHANNELLING SL */}
        {tab === "echannelling" && (
          <AdminEChannellingPanel
            providers={data.channelProviders}
            mappings={data.channelMappings}
            doctors={data.doctors.map((d) => ({
              id: d.id,
              fullname: d.fullname,
              specialty: d.specialty,
            }))}
            onNotice={(n) => setNotice(n)}
          />
        )}

        {/* DOCTORS */}
        {tab === "doctors" && (
          <div className="space-y-6">
            <form
              onSubmit={createDoctor}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Plus className="h-5 w-5 text-teal-600" />
                Add Doctor Account
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <input
                  type="text"
                  required
                  placeholder="Dr. Full Name"
                  value={docForm.fullname}
                  onChange={(e) =>
                    setDocForm((p) => ({ ...p, fullname: e.target.value }))
                  }
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Specialty (e.g. Neurologist)"
                  value={docForm.specialty}
                  onChange={(e) =>
                    setDocForm((p) => ({ ...p, specialty: e.target.value }))
                  }
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
                <input
                  type="email"
                  required
                  placeholder="doctor@clinic.lk"
                  value={docForm.email}
                  onChange={(e) =>
                    setDocForm((p) => ({ ...p, email: e.target.value }))
                  }
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
                <input
                  type="tel"
                  required
                  placeholder="+94771234567"
                  value={docForm.phone}
                  onChange={(e) =>
                    setDocForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Available Days (Mon, Wed)"
                  value={docForm.availableDays}
                  onChange={(e) =>
                    setDocForm((p) => ({ ...p, availableDays: e.target.value }))
                  }
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Strong Temp Password"
                  value={docForm.password}
                  onChange={(e) =>
                    setDocForm((p) => ({ ...p, password: e.target.value }))
                  }
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={creatingDoc}
                className="mt-4 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {creatingDoc ? "Creating..." : "Create Doctor Login"}
              </button>
            </form>

            <div className="space-y-3">
              {data.doctors.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-900">
                        {doc.fullname}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          doc.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {doc.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p className="text-sm text-teal-700">{doc.specialty}</p>
                    <p className="text-xs text-slate-500">
                      {doc.email} • {doc.phone} • {doc.availableDays} •{" "}
                      {doc.appointmentCount} bookings
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void toggleDoctorStatus(doc.id, !doc.isActive)
                      }
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {doc.isActive ? "Deactivate" : "Activate"}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="password"
                        placeholder="New strong password"
                        value={resetPasswords[doc.id] ?? ""}
                        onChange={(e) =>
                          setResetPasswords((p) => ({
                            ...p,
                            [doc.id]: e.target.value,
                          }))
                        }
                        className="w-40 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => void resetDoctorPassword(doc.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Reset
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* USERS */}
        {tab === "users" && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Bookings</th>
                    <th className="px-4 py-3">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {u.fullname}
                        </p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{u.phone}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.role === "ADMIN"
                              ? "bg-slate-900 text-white"
                              : "bg-teal-50 text-teal-800"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">
                        {u.appointmentCount}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatTimestamp(u.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MESSAGES */}
        {tab === "messages" && (
          <div className="space-y-3">
            {data.messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl border p-5 shadow-xs ${
                  msg.isRead
                    ? "border-slate-200 bg-white"
                    : "border-teal-300 bg-teal-50/40"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{msg.fullname}</p>
                    <p className="text-xs text-slate-500">
                      {msg.email} • {formatTimestamp(msg.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleMessageRead(msg.id, !msg.isRead)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {msg.isRead ? "Mark Unread" : "Mark Read"}
                  </button>
                </div>
                <p className="mt-3 text-sm text-slate-700">{msg.message}</p>
              </div>
            ))}
            {data.messages.length === 0 && (
              <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No contact messages yet.
              </p>
            )}
          </div>
        )}

        {/* ASSISTANT LOGS */}
        {tab === "assistant" && (
          <div className="space-y-3">
            {data.assistantLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <UrgencyBadge urgency={log.urgency} />
                    <span className="text-xs font-semibold text-slate-700">
                      {log.userName ?? `Guest (${log.sessionToken.slice(0, 10)})`}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-500">
                      {log.engine}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">
                    {formatTimestamp(log.createdAt)}
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  Patient: {log.userMessage}
                </p>
                <p className="mt-1.5 text-sm text-slate-600">
                  Assistant: {log.botReply}
                </p>
              </div>
            ))}
            {data.assistantLogs.length === 0 && (
              <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No AI assistant logs recorded yet.
              </p>
            )}
          </div>
        )}

        {/* SECURITY AUDIT LOGS */}
        {tab === "audit" && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.auditLogs.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-4 py-3 text-slate-500">
                        {formatTimestamp(entry.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                        {entry.action}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <span className="font-semibold">{entry.actorRole}</span>
                        {entry.actorEmail ? ` • ${entry.actorEmail}` : ""}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500">
                        {entry.ipAddress ?? "-"}
                      </td>
                    </tr>
                  ))}
                  {data.auditLogs.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No audit entries yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
