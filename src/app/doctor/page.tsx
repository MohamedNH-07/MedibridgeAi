import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { DoctorAppointmentsClient } from "@/components/DoctorAppointmentsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Doctor Panel",
};

export default async function DoctorDashboardPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "DOCTOR") {
    redirect("/doctor/login");
  }

  const appointments = await prisma.appointment.findMany({
    where: { doctorId: user.id },
    orderBy: [{ appointmentDate: "desc" }, { appointmentTime: "desc" }],
    select: {
      id: true,
      bookingCode: true,
      patientName: true,
      email: true,
      phone: true,
      nic: true,
      appointmentDate: true,
      appointmentTime: true,
      visitType: true,
      reason: true,
      status: true,
    },
  });

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = appointments.filter(
    (a) =>
      a.appointmentDate >= today &&
      a.status !== "COMPLETED" &&
      a.status !== "CANCELLED"
  ).length;
  const pending = appointments.filter(
    (a) => a.status === "PENDING_CONFIRMATION"
  ).length;
  const completed = appointments.filter((a) => a.status === "COMPLETED").length;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              Doctor Workspace
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              {user.fullname}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {user.specialty} • Clinic Days:{" "}
              <strong className="text-slate-800">{user.availableDays}</strong>
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-semibold text-slate-500 uppercase">
              Total Assigned
            </p>
            <p className="mt-1 text-3xl font-extrabold text-slate-900">
              {appointments.length}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-semibold text-slate-500 uppercase">
              Upcoming
            </p>
            <p className="mt-1 text-3xl font-extrabold text-teal-700">
              {upcoming}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-semibold text-slate-500 uppercase">
              Pending
            </p>
            <p className="mt-1 text-3xl font-extrabold text-amber-600">
              {pending}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-semibold text-slate-500 uppercase">
              Completed
            </p>
            <p className="mt-1 text-3xl font-extrabold text-emerald-600">
              {completed}
            </p>
          </div>
        </div>

        <section className="mt-8">
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            Assigned Patient Bookings
          </h2>
          <DoctorAppointmentsClient initialAppointments={appointments} />
        </section>
      </main>

      <Footer />
    </div>
  );
}
