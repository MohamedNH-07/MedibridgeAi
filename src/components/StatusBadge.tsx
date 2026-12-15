import {
  APPOINTMENT_STATUS_LABELS,
  type AppointmentStatusValue,
} from "@/lib/validation";

export function AppointmentStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING_CONFIRMATION:
      "bg-amber-50 text-amber-800 ring-amber-600/20",
    CONFIRMED:
      "bg-teal-50 text-teal-800 ring-teal-600/20",
    COMPLETED:
      "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
    CANCELLED:
      "bg-rose-50 text-rose-800 ring-rose-600/20",
  };

  const label =
    APPOINTMENT_STATUS_LABELS[status as AppointmentStatusValue] ?? status;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        styles[status] ?? "bg-slate-100 text-slate-700 ring-slate-500/20"
      }`}
    >
      {label}
    </span>
  );
}

export function UrgencyBadge({ urgency }: { urgency: string }) {
  const styles: Record<string, string> = {
    EMERGENCY: "bg-rose-600 text-white",
    URGENT: "bg-amber-500 text-white",
    ROUTINE: "bg-teal-100 text-teal-900",
    SELF_CARE: "bg-slate-100 text-slate-700",
  };

  const labels: Record<string, string> = {
    EMERGENCY: "Emergency Alert",
    URGENT: "Prompt Care",
    ROUTINE: "Routine Visit",
    SELF_CARE: "Self-Care & Monitor",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        styles[urgency] ?? "bg-slate-100 text-slate-700"
      }`}
    >
      {labels[urgency] ?? urgency}
    </span>
  );
}
