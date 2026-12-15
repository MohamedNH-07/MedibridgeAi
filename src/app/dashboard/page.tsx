import Link from "next/link";
import { redirect } from "next/navigation";
import { Bot, CalendarPlus, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { getInitials } from "@/lib/security";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PatientBookingsClient } from "@/components/PatientBookingsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Bookings",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ booked?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?reason=auth&next=/dashboard");
  }
  if (user.role === "DOCTOR") {
    redirect("/doctor");
  }

  const [{ booked }, appointments] = await Promise.all([
    searchParams,
    prisma.appointment.findMany({
      where: { userId: user.id },
      orderBy: [
        { appointmentDate: "desc" },
        { appointmentTime: "desc" },
        { createdAt: "desc" },
      ],
      select: {
        id: true,
        bookingCode: true,
        nic: true,
        appointmentDate: true,
        appointmentTime: true,
        visitType: true,
        reason: true,
        status: true,
        channelSource: true,
        hospitalBranch: true,
        externalChannelRef: true,
        channelProvider: {
          select: { name: true },
        },
        doctor: {
          select: {
            fullname: true,
            specialty: true,
          },
        },
      },
    }),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const upcomingCount = appointments.filter(
    (a) =>
      a.appointmentDate >= today &&
      a.status !== "COMPLETED" &&
      a.status !== "CANCELLED"
  ).length;
  const pendingCount = appointments.filter(
    (a) => a.status === "PENDING_CONFIRMATION"
  ).length;
  const completedCount = appointments.filter(
    (a) => a.status === "COMPLETED"
  ).length;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              Patient Workspace
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              My Bookings &amp; Care Profile
            </h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/book"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700"
            >
              <CalendarPlus className="h-4 w-4" />
              New Booking
            </Link>
            <Link
              href="/assistant"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-600 hover:text-teal-700"
            >
              <Bot className="h-4 w-4 text-teal-600" />
              Ask AI Assistant
            </Link>
          </div>
        </div>

        {booked && (
          <div
            role="status"
            className="mt-6 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-900"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>
              Appointment reserved! Your booking code is{" "}
              <strong className="font-mono">{booked}</strong>.
            </span>
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Profile sidebar */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-lg font-bold text-white">
                  {getInitials(user.fullname)}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold text-slate-900">
                    {user.fullname}
                  </h2>
                  <p className="truncate text-sm text-slate-500">{user.email}</p>
                </div>
              </div>

              <dl className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Phone</dt>
                  <dd className="font-semibold text-slate-900">{user.phone}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Patient ID</dt>
                  <dd className="font-mono text-xs font-semibold text-teal-700">
                    MB-{getInitials(user.fullname)}-{user.id.slice(-6).toUpperCase()}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Care Mode</dt>
                  <dd className="font-semibold text-slate-900">
                    Clinic &amp; Online
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900">
                Before Your Visit
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
                <li>• Arrive 10 minutes before clinic appointments.</li>
                <li>• Bring prior lab reports or current prescriptions.</li>
                <li>
                  • Cancelling an appointment immediately releases the slot for
                  other patients.
                </li>
              </ul>
            </div>
          </aside>

          {/* Bookings main */}
          <div className="space-y-6 lg:col-span-8">
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Upcoming
                </p>
                <p className="mt-1 text-3xl font-extrabold text-teal-700">
                  {upcomingCount}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Pending
                </p>
                <p className="mt-1 text-3xl font-extrabold text-amber-600">
                  {pendingCount}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Completed
                </p>
                <p className="mt-1 text-3xl font-extrabold text-emerald-600">
                  {completedCount}
                </p>
              </div>
            </div>

            <PatientBookingsClient initialAppointments={appointments} />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
