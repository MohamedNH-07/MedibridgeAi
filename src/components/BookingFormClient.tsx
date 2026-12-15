"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CalendarCheck,
  Clock,
  ExternalLink,
  Link2,
  RefreshCw,
  ShieldAlert,
  Video,
} from "lucide-react";
import { VISIT_TYPES, VISIT_TYPE_LABELS } from "@/lib/validation";

interface DoctorChannelOption {
  id: string;
  externalDoctorCode: string;
  hospitalBranch: string;
  consultationFeeLkr: number;
  sessionSchedule: string;
  externalBookingUrl: string | null;
  provider: {
    name: string;
    portalUrl: string;
    channellingFeeLkr: number;
  };
}

interface DoctorOption {
  id: string;
  fullname: string;
  specialty: string;
  availableDays: string;
  channelMappings?: DoctorChannelOption[];
}

interface SlotItem {
  time: string;
  period: "Morning" | "Afternoon" | "Evening";
  available: boolean;
}

interface BookingFormClientProps {
  doctors: DoctorOption[];
  defaultDoctorId: string;
  defaultReason?: string;
  defaultName: string;
  defaultEmail: string;
  defaultPhone: string;
}

function getTodayDateString() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function BookingFormClient({
  doctors,
  defaultDoctorId,
  defaultReason = "",
  defaultName,
  defaultEmail,
  defaultPhone,
}: BookingFormClientProps) {
  const router = useRouter();
  const today = getTodayDateString();

  const [doctorId, setDoctorId] = useState(
    defaultDoctorId || doctors[0]?.id || ""
  );
  const [patientName, setPatientName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState(defaultPhone);
  const [nic, setNic] = useState("");
  const [appointmentDate, setAppointmentDate] = useState(today);
  const [appointmentTime, setAppointmentTime] = useState("");
  const [visitType, setVisitType] = useState<string>("CLINIC_VISIT");
  const [reason, setReason] = useState(defaultReason);
  const [channelMappingId, setChannelMappingId] = useState<string>("");
  const [externalChannelRef, setExternalChannelRef] = useState<string>("");

  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedDoctor = doctors.find((d) => d.id === doctorId);
  const doctorChannels = selectedDoctor?.channelMappings ?? [];
  const selectedChannel = doctorChannels.find((c) => c.id === channelMappingId);

  // Fetch live occupied/available slots whenever doctor or date changes
  useEffect(() => {
    if (!doctorId || !appointmentDate) return;
    let cancelled = false;

    async function loadSlots() {
      setLoadingSlots(true);
      try {
        const res = await fetch(
          `/api/appointments/slots?doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(appointmentDate)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { slots?: SlotItem[] };
        if (cancelled || !data.slots) return;
        setSlots(data.slots);
        // Auto-select first available slot if current selection is unavailable
        setAppointmentTime((prev) => {
          const stillOpen = data.slots?.some(
            (s) => s.time === prev && s.available
          );
          if (stillOpen) return prev;
          return data.slots?.find((s) => s.available)?.time ?? "";
        });
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    }

    void loadSlots();
    return () => {
      cancelled = true;
    };
  }, [doctorId, appointmentDate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!appointmentTime) {
      setError("Please select an available time slot.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId,
          patientName,
          email,
          phone,
          nic,
          appointmentDate,
          appointmentTime,
          visitType,
          reason,
          channelMappingId: channelMappingId || undefined,
          externalChannelRef: externalChannelRef.trim() || undefined,
        }),
      });

      const data = (await res.json()) as {
        appointment?: { bookingCode: string };
        error?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Appointment could not be booked.");
        return;
      }

      const code = data.appointment?.bookingCode ?? "";
      router.push(`/dashboard?booked=${encodeURIComponent(code)}`);
      router.refresh();
    } catch {
      setError("Network error while saving your booking.");
    } finally {
      setSubmitting(false);
    }
  }

  const periods: Array<"Morning" | "Afternoon" | "Evening"> = [
    "Morning",
    "Afternoon",
    "Evening",
  ];

  const visitIcons: Record<string, typeof Building2> = {
    CLINIC_VISIT: Building2,
    ONLINE_CONSULTATION: Video,
    FOLLOW_UP: RefreshCw,
  };

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
            <Clock className="h-3.5 w-3.5" />
            Real-Time Slot Availability
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            Book your appointment
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Live availability syncs directly from PostgreSQL. Occupied slots are
            disabled automatically so double bookings never occur.
          </p>
        </div>

        {selectedDoctor && (
          <div className="rounded-3xl border border-teal-200 bg-gradient-to-br from-teal-50 to-white p-5 shadow-xs">
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              Selected Specialist
            </p>
            <p className="mt-1.5 text-lg font-extrabold text-slate-900">
              {selectedDoctor.fullname}
            </p>
            <p className="text-sm font-semibold text-teal-700">
              {selectedDoctor.specialty}
            </p>
            <p className="mt-3 text-xs text-slate-600">
              Regular Clinic Days:{" "}
              <strong className="text-slate-900">
                {selectedDoctor.availableDays}
              </strong>
            </p>
            {appointmentDate && appointmentTime && (
              <div className="mt-4 rounded-2xl border border-teal-200 bg-white px-3.5 py-2.5 text-xs">
                <span className="text-slate-500">Selected Slot: </span>
                <strong className="font-mono text-teal-800">
                  {appointmentDate} @ {appointmentTime}
                </strong>
              </div>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <div className="flex items-center gap-2 font-bold">
            <ShieldAlert className="h-4 w-4 text-amber-700" />
            Emergency Notice
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-800">
            This scheduler is for non-emergency care. For urgent symptoms, dial{" "}
            <strong>1990 (Suwa Seriya)</strong> or go to the nearest hospital
            emergency unit immediately.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-8"
      >
        <h2 className="text-xl font-bold text-slate-900">
          1. Select Specialist, Date &amp; Live Slot
        </h2>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="mt-5 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="book-doctor"
                className="block text-sm font-semibold text-slate-700"
              >
                Doctor &amp; Specialty
              </label>
              <select
                id="book-doctor"
                required
                value={doctorId}
                onChange={(e) => {
                  setDoctorId(e.target.value);
                  setChannelMappingId("");
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.fullname} — {doc.specialty}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="book-date"
                className="block text-sm font-semibold text-slate-700"
              >
                Appointment Date
              </label>
              <input
                id="book-date"
                type="date"
                required
                min={today}
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Interactive Live Time-Slot Pill Grid */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                Available Time Slots
              </span>
              <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
                  Selected
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-white ring-1 ring-slate-300" />
                  Open
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                  Booked
                </span>
              </div>
            </div>

            {loadingSlots ? (
              <p className="py-6 text-center text-xs text-slate-500">
                Checking live schedule...
              </p>
            ) : (
              <div className="space-y-3">
                {periods.map((period) => {
                  const items = slots.filter((s) => s.period === period);
                  if (items.length === 0) return null;
                  return (
                    <div key={period}>
                      <p className="mb-1.5 text-[11px] font-semibold text-slate-500 uppercase">
                        {period}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {items.map((slot) => {
                          const selected = appointmentTime === slot.time;
                          return (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={!slot.available}
                              onClick={() => setAppointmentTime(slot.time)}
                              className={`rounded-xl px-3 py-2 font-mono text-xs font-semibold transition ${
                                !slot.available
                                  ? "cursor-not-allowed bg-slate-200/80 text-slate-400 line-through"
                                  : selected
                                    ? "bg-teal-600 text-white shadow-sm ring-2 ring-teal-600/30"
                                    : "border border-slate-200 bg-white text-slate-700 hover:border-teal-500 hover:text-teal-700"
                              }`}
                            >
                              {slot.time}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sri Lanka eChannelling / Hospital Channel Selector */}
          {doctorChannels.length > 0 && (
            <div className="rounded-2xl border border-teal-200/80 bg-teal-50/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-teal-900 uppercase">
                  <Link2 className="h-3.5 w-3.5 text-teal-600" />
                  Booking Channel (Direct or Sri Lanka eChannelling)
                </span>
                {selectedChannel && (
                  <a
                    href={
                      selectedChannel.externalBookingUrl ||
                      selectedChannel.provider.portalUrl
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                  >
                    Open {selectedChannel.provider.name}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setChannelMappingId("")}
                  className={`rounded-xl border p-3 text-left transition ${
                    channelMappingId === ""
                      ? "border-teal-600 bg-white ring-2 ring-teal-600/20"
                      : "border-slate-200 bg-white/80 hover:border-slate-300"
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900">
                    MediBridge Direct Clinic
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    No extra channelling surcharge
                  </p>
                </button>

                {doctorChannels.map((ch) => {
                  const active = channelMappingId === ch.id;
                  const totalLkr =
                    ch.consultationFeeLkr + ch.provider.channellingFeeLkr;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setChannelMappingId(ch.id)}
                      className={`rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-teal-600 bg-white ring-2 ring-teal-600/20"
                          : "border-slate-200 bg-white/80 hover:border-teal-300"
                      }`}
                    >
                      <p className="text-xs font-bold text-teal-900">
                        {ch.provider.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-600">
                        {ch.hospitalBranch}
                      </p>
                      <p className="mt-1 font-mono text-[11px] font-bold text-slate-800">
                        Total: LKR {totalLkr.toLocaleString()}{" "}
                        <span className="font-sans font-normal text-slate-500">
                          ({ch.externalDoctorCode})
                        </span>
                      </p>
                    </button>
                  );
                })}
              </div>

              {selectedChannel && (
                <div className="mt-3">
                  <label
                    htmlFor="book-ech-ref"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Existing eChannelling / Doc990 Reference # (Optional)
                  </label>
                  <input
                    id="book-ech-ref"
                    type="text"
                    maxLength={64}
                    value={externalChannelRef}
                    onChange={(e) => setExternalChannelRef(e.target.value)}
                    placeholder="e.g. ECH-992841 (leave blank if new)"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs uppercase focus:border-teal-600 focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}

          {/* Visit Type Selector Cards */}
          <div>
            <span className="block text-sm font-semibold text-slate-700">
              Visit Type
            </span>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {VISIT_TYPES.map((vt) => {
                const Icon = visitIcons[vt] ?? Building2;
                const active = visitType === vt;
                return (
                  <button
                    key={vt}
                    type="button"
                    onClick={() => setVisitType(vt)}
                    className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-left text-xs font-bold transition ${
                      active
                        ? "border-teal-600 bg-teal-50 text-teal-900 shadow-2xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-teal-600" : "text-slate-400"
                      }`}
                    />
                    <span>{VISIT_TYPE_LABELS[vt]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-slate-200" />
          <h2 className="text-xl font-bold text-slate-900">
            2. Patient Details
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="book-name"
                className="block text-sm font-semibold text-slate-700"
              >
                Patient Full Name
              </label>
              <input
                id="book-name"
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="book-nic"
                className="block text-sm font-semibold text-slate-700"
              >
                Sri Lankan NIC Number
              </label>
              <input
                id="book-nic"
                type="text"
                required
                value={nic}
                onChange={(e) => setNic(e.target.value)}
                placeholder="e.g. 200112345678 or 981234567V"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 uppercase focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="book-email"
                className="block text-sm font-semibold text-slate-700"
              >
                Email Address
              </label>
              <input
                id="book-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="book-phone"
                className="block text-sm font-semibold text-slate-700"
              >
                Phone Number
              </label>
              <input
                id="book-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+94 77 123 4567"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="book-reason"
              className="block text-sm font-semibold text-slate-700"
            >
              Reason for Visit / Symptoms
            </label>
            <textarea
              id="book-reason"
              required
              minLength={5}
              maxLength={1000}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Briefly describe your symptoms, duration, or consultation request..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || doctors.length === 0 || !appointmentTime}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-teal-600/20 transition hover:bg-teal-700 disabled:opacity-60"
          >
            <CalendarCheck className="h-4 w-4" />
            {submitting
              ? "Locking time slot..."
              : `Confirm Booking${appointmentTime ? ` (${appointmentTime})` : ""}`}
          </button>
        </div>
      </form>
    </div>
  );
}
