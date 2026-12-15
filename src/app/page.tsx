import Image from "next/image";
import Link from "next/link";
import {
  Bot,
  CalendarCheck,
  CheckCircle2,
  HeartPulse,
  Lock,
  Mail,
  MapPin,
  Phone,
  Pill,
  ShieldCheck,
  Stethoscope,
  Video,
} from "lucide-react";
import { prisma, resolvePostgresUrl } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ContactForm, DoctorDirectory } from "@/components/HomeInteractive";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const dbConfigured = Boolean(resolvePostgresUrl());
  let user = null;
  let doctors: Array<{
    id: string;
    fullname: string;
    specialty: string;
    availableDays: string;
    bio: string | null;
  }> = [];
  let doctorCount = 0;
  let appointmentCount = 0;

  if (dbConfigured) {
    [user, doctors, doctorCount, appointmentCount] = await Promise.all([
      getSessionUser(),
      prisma.doctor.findMany({
        where: { isActive: true },
        orderBy: { fullname: "asc" },
        select: {
          id: true,
          fullname: true,
          specialty: true,
          availableDays: true,
          bio: true,
        },
      }),
      prisma.doctor.count({ where: { isActive: true } }),
      prisma.appointment.count(),
    ]);
  }

  const features = [
    {
      icon: Bot,
      title: "AI Symptom Triage",
      description:
        "Server-verified clinical triage with instant red-flag emergency detection and specialty matching.",
    },
    {
      icon: CalendarCheck,
      title: "Conflict-Free Scheduling",
      description:
        "Atomic slot locking prevents double bookings and generates a unique tracking code for every visit.",
    },
    {
      icon: Stethoscope,
      title: "Verified Specialists",
      description:
        "Consult General Physicians, Cardiologists, Dermatologists, and Pediatricians online or in-clinic.",
    },
    {
      icon: Lock,
      title: "Hardened Security",
      description:
        "Signed HTTP-only sessions, bcrypt-12 hashing, CSRF protection, strict validation, and audit trails.",
    },
  ];

  const services = [
    {
      icon: Video,
      title: "Online Consultation",
      description:
        "Meet verified doctors remotely with pre-visit intake notes and seamless status tracking.",
    },
    {
      icon: Bot,
      title: "AI Health Assistant",
      description:
        "Prepare your symptoms before care and get immediate urgency guidance 24/7.",
    },
    {
      icon: CalendarCheck,
      title: "Clinic Appointments",
      description:
        "Reserve clinic visits in under a minute with Sri Lankan NIC verification and instant booking IDs.",
    },
    {
      icon: Pill,
      title: "Follow-Up Continuity",
      description:
        "Track upcoming, pending, and completed consultations in one private patient dashboard.",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />

      {!dbConfigured && (
        <div
          role="alert"
          className="border-b border-amber-300 bg-amber-50 px-4 py-3 text-center text-sm font-medium text-amber-900"
        >
          PostgreSQL database not connected yet. Open{" "}
          <strong>Vercel → Storage → Create Database → Neon Postgres</strong>{" "}
          and connect it to this project, then redeploy.
        </div>
      )}

      <main className="flex-1">
        {/* HERO */}
        <section
          id="home"
          className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-teal-50/70 via-white to-slate-50"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                Trusted Digital Care • Colombo, Sri Lanka
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                Your Health,{" "}
                <span className="text-teal-600">Powered by AI</span> &amp;
                Verified Doctors
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Book clinic or online appointments without double-booking
                conflicts, check symptoms with our safety-first AI assistant,
                and track every visit from one secure workspace.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href={user ? "/book" : "/register"}
                  className="inline-flex items-center justify-center rounded-xl bg-teal-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
                >
                  {user ? "Book Appointment" : "Get Started Free"}
                </Link>
                <Link
                  href="/assistant"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition hover:border-teal-600 hover:text-teal-700"
                >
                  <Bot className="h-4 w-4 text-teal-600" />
                  Try AI Symptom Assistant
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-600" />
                  Instant MB booking code
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-600" />
                  1990 emergency detection
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-600" />
                  {doctorCount} active specialists
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-lg">
              <div className="relative overflow-hidden rounded-3xl border border-teal-100 bg-white p-6 shadow-xl shadow-teal-900/5">
                <Image
                  src="/images/doctor-illustration.png"
                  alt="MediBridge AI Doctor Illustration"
                  width={540}
                  height={460}
                  priority
                  className="mx-auto h-auto w-full rounded-2xl object-contain"
                />
                <div className="mt-4 grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-3.5 text-center">
                  <div>
                    <p className="text-lg font-bold text-teal-700">24/7</p>
                    <p className="text-xs text-slate-500">AI Triage</p>
                  </div>
                  <div className="border-x border-slate-200">
                    <p className="text-lg font-bold text-teal-700">
                      {doctorCount}+
                    </p>
                    <p className="text-xs text-slate-500">Doctors</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-teal-700">
                      {appointmentCount > 0 ? `${appointmentCount}+` : "10K+"}
                    </p>
                    <p className="text-xs text-slate-500">Visits Booked</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* WHY CHOOSE US */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              Why MediBridge AI
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Built for modern clinical safety and speed
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* DOCTORS DIRECTORY */}
        <section
          id="doctors"
          className="border-y border-slate-200/80 bg-slate-100/60 py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
                  Clinical Team
                </p>
                <h2 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                  Find and book a verified doctor
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Filter by specialty or search by name and available clinic
                  days.
                </p>
              </div>
              <Link
                href="/book"
                className="inline-flex items-center justify-center rounded-xl border border-teal-600 bg-white px-4 py-2.5 text-sm font-semibold text-teal-700 transition hover:bg-teal-50"
              >
                Open Full Booking Form
              </Link>
            </div>

            <DoctorDirectory doctors={doctors} />
          </div>
        </section>

        {/* SERVICES */}
        <section
          id="services"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              Services
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              End-to-end care coordination
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => {
              const Icon = service.icon;
              return (
                <article
                  key={service.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-teal-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {service.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* ABOUT */}
        <section
          id="about"
          className="border-y border-slate-200/80 bg-white py-16"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
                About MediBridge AI
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Faster, safer, and more accessible medical care
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                MediBridge AI connects patients, clinicians, and clinic
                administrators inside a single security-hardened platform. Every
                booking is tracked end-to-end with verified Sri Lankan NIC
                records, atomic conflict prevention, and role-isolated portals.
              </p>

              <div className="mt-8 grid grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-2xl font-extrabold text-teal-700">10K+</p>
                  <p className="mt-1 text-xs font-medium text-slate-600">
                    Patients Helped
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-2xl font-extrabold text-teal-700">
                    {doctorCount}+
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-600">
                    Verified Doctors
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-2xl font-extrabold text-teal-700">24/7</p>
                  <p className="mt-1 text-xs font-medium text-slate-600">
                    AI Triage Support
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-teal-100 bg-gradient-to-br from-teal-900 via-slate-900 to-slate-900 p-8 text-white shadow-lg">
              <div className="flex items-center gap-3">
                <HeartPulse className="h-7 w-7 text-teal-400" />
                <h3 className="text-xl font-bold">
                  Dedicated Portals for Every Role
                </h3>
              </div>
              <ul className="mt-6 space-y-4 text-sm text-slate-300">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                  <span>
                    <strong className="text-white">Patient Portal:</strong>{" "}
                    Search doctors, book slots without collisions, cancel
                    pending requests, and chat with the AI symptom assistant.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                  <span>
                    <strong className="text-white">Doctor Portal:</strong> View
                    strictly assigned bookings, review patient NIC &amp; visit
                    reasons, and update consultation statuses.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                  <span>
                    <strong className="text-white">Admin Console:</strong>{" "}
                    Manage clinical staff, reset passwords with instant session
                    revocation, triage contact messages, and inspect security
                    audit logs.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* CONTACT */}
        <section
          id="contact"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
        >
          <div className="grid items-start gap-10 lg:grid-cols-2">
            <div>
              <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
                Contact Clinic Support
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Questions about bookings or care?
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Reach out to our care coordination team for assistance with
                appointments, doctor availability, or clinic inquiries.
              </p>

              <div className="mt-8 space-y-4 text-sm text-slate-700">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Mail className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs text-slate-500">Email</p>
                    <p className="font-semibold">support@medibridgeai.com</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Phone className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs text-slate-500">Phone</p>
                    <p className="font-semibold">+94 77 123 4567</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs text-slate-500">Location</p>
                    <p className="font-semibold">Colombo, Sri Lanka</p>
                  </div>
                </div>
              </div>
            </div>

            <ContactForm
              defaultName={user?.fullname ?? ""}
              defaultEmail={user?.email ?? ""}
            />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
