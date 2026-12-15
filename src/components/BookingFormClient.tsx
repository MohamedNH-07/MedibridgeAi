"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, ShieldAlert } from "lucide-react";
import { VISIT_TYPES, VISIT_TYPE_LABELS } from "@/lib/validation";

interface DoctorOption {
  id: string;
  fullname: string;
  specialty: string;
  availableDays: string;
}

interface BookingFormClientProps {
  doctors: DoctorOption[];
  defaultDoctorId: string;
  defaultName: string;
  defaultEmail: string;
  defaultPhone: string;
}

const TIME_SLOTS = [
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "18:00",
  "19:00",
];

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
  const [appointmentTime, setAppointmentTime] = useState("10:00");
  const [visitType, setVisitType] = useState<string>("CLINIC_VISIT");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedDoctor = doctors.find((d) => d.id === doctorId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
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
      router.push(
        `/dashboard?booked=${encodeURIComponent(code)}`
      );
      router.refresh();
    } catch {
      setError("Network error while saving your booking.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-5">
        <div>
          <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
            Conflict-Free Booking
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Request care with the right specialist
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Select your preferred doctor, date, time slot, and visit type. Your
            slot is locked atomically in our database so two patients can never
            be double-booked for the same time.
          </p>
        </div>

        {selectedDoctor && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5">
            <p className="text-xs font-semibold text-teal-700 uppercase">
              Selected Specialist
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {selectedDoctor.fullname}
            </p>
            <p className="text-sm font-medium text-teal-800">
              {selectedDoctor.specialty}
            </p>
            <p className="mt-2 text-xs text-slate-600">
              Available clinic days:{" "}
              <strong className="text-slate-900">
                {selectedDoctor.availableDays}
              </strong>
            </p>
          </div>
        )}

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <div className="flex items-center gap-2 font-bold">
            <ShieldAlert className="h-4 w-4 text-amber-700" />
            Emergency Notice
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-800">
            This form is for routine and scheduled consultations. If symptoms
            are urgent or life-threatening, dial <strong>1990</strong> or visit
            emergency care immediately.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7"
      >
        <h2 className="text-xl font-bold text-slate-900">
          Appointment Details
        </h2>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="book-name"
                className="block text-sm font-medium text-slate-700"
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
                className="block text-sm font-medium text-slate-700"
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
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 uppercase focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="book-email"
                className="block text-sm font-medium text-slate-700"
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
                className="block text-sm font-medium text-slate-700"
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
              htmlFor="book-doctor"
              className="block text-sm font-medium text-slate-700"
            >
              Doctor &amp; Specialty
            </label>
            <select
              id="book-doctor"
              required
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.fullname} — {doc.specialty} ({doc.availableDays})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="book-date"
                className="block text-sm font-medium text-slate-700"
              >
                Date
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

            <div>
              <label
                htmlFor="book-time"
                className="block text-sm font-medium text-slate-700"
              >
                Time Slot
              </label>
              <select
                id="book-time"
                required
                value={appointmentTime}
                onChange={(e) => setAppointmentTime(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="book-visit-type"
                className="block text-sm font-medium text-slate-700"
              >
                Visit Type
              </label>
              <select
                id="book-visit-type"
                required
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {VISIT_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {VISIT_TYPE_LABELS[vt]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="book-reason"
              className="block text-sm font-medium text-slate-700"
            >
              Reason for Visit
            </label>
            <textarea
              id="book-reason"
              required
              minLength={5}
              maxLength={1000}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Briefly describe your symptoms or consultation request..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || doctors.length === 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
          >
            <CalendarCheck className="h-4 w-4" />
            {submitting
              ? "Reserving time slot..."
              : "Confirm Appointment Request"}
          </button>
        </div>
      </form>
    </div>
  );
}
