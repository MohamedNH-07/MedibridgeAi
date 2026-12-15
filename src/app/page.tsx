import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Baby,
  Bot,
  CalendarCheck,
  CheckCircle2,
  Clock,
  HeartPulse,
  Lock,
  Mail,
  MapPin,
  Phone,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Video,
} from "lucide-react";
import { prisma, resolvePostgresUrl } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  ContactForm,
  DoctorDirectory,
  FaqAccordion,
} from "@/components/HomeInteractive";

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
    channelMappings: Array<{
      id: string;
      hospitalBranch: string;
      consultationFeeLkr: number;
      externalDoctorCode: string;
      provider: { name: string; channellingFeeLkr: number };
    }>;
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
          channelMappings: {
            where: { isActive: true, provider: { isEnabled: true } },
            select: {
              id: true,
              hospitalBranch: true,
              consultationFeeLkr: true,
              externalDoctorCode: true,
              provider: {
                select: { name: true, channellingFeeLkr: true },
              },
            },
          },
        },
      }),
      prisma.doctor.count({ where: { isActive: true } }),
      prisma.appointment.count(),
    ]);
  }

  const specialties = [
    {
      icon: Stethoscope,
      name: "General Medicine",
      summary: "Primary consultations, acute fevers, blood pressure & annual health checks.",
      tag: "Most Booked",
    },
    {
      icon: HeartPulse,
      name: "Cardiology",
      summary: "Cardiac risk screening, hypertension care, palpitations & ECG follow-ups.",
      tag: "Specialist",
    },
    {
      icon: Sparkles,
      name: "Dermatology",
      summary: "Eczema, allergic rashes, clinical acne & chronic skin care management.",
      tag: "Clinic & Online",
    },
    {
      icon: Baby,
      name: "Pediatrics",
      summary: "Child wellness checks, fever assessments, growth & family care guidance.",
      tag: "Family Care",
    },
  ];

  const steps = [
    {
      num: "01",
      title: "Check Symptoms with AI",
      description:
        "Describe what you feel in plain language. Our server-verified triage engine flags urgent red signs and suggests the right specialist.",
    },
    {
      num: "02",
      title: "Reserve a Live Time Slot",
      description:
        "See real-time open Morning, Afternoon, and Evening slots with atomic conflict protection so double bookings never happen.",
    },
    {
      num: "03",
      title: "Consult & Track Anywhere",
      description:
        "Receive an instant MB booking code, attend in-clinic or online, and track doctor confirmation live with your NIC.",
    },
  ];

  const testimonials = [
    {
      quote:
        "I checked my son's fever on the AI assistant at midnight, saw the Pediatrician's open morning slot, and got confirmed within minutes.",
      name: "Dilini Jayasinghe",
      role: "Colombo 05 • Pediatric Visit",
    },
    {
      quote:
        "Being able to see real available slots and track my booking code with my NIC makes clinic visits completely stress-free.",
      name: "Roshan Fernando",
      role: "Dehiwala • Cardiology Follow-up",
    },
    {
      quote:
        "Our doctors see only their assigned bookings with clear patient intake notes and NIC details — zero paperwork confusion.",
      name: "Dr. Aisha Perera",
      role: "General Physician • MediBridge Network",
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
          className="bg-clinical-grid relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-teal-50/70 via-white to-slate-50"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-teal-800 shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Live Appointment Slots • Sri Lanka&apos;s Digital Care Network
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
                Modern Healthcare,{" "}
                <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
                  Guided by AI
                </span>{" "}
                &amp; Verified Doctors
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Get instant safety-first symptom triage, reserve real-time
                clinic or telehealth slots without double-booking conflicts, and
                manage every consultation in one encrypted workspace.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href={user ? "/book" : "/register"}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-teal-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-teal-600/20 transition hover:bg-teal-700"
                >
                  {user ? "Book Live Slot" : "Book Appointment Free"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/assistant"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 shadow-2xs transition hover:border-teal-600 hover:text-teal-700"
                >
                  <Bot className="h-4 w-4 text-teal-600" />
                  Try AI Triage
                </Link>
                <Link
                  href="/track"
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 py-3.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <SearchCheck className="h-4 w-4 text-teal-600" />
                  Track Booking
                </Link>
              </div>

              <div className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-slate-200/80 pt-6">
                <div>
                  <p className="text-2xl font-extrabold text-slate-900">
                    {doctorCount || 4}+
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    Verified Specialists
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900">
                    {appointmentCount > 10 ? `${appointmentCount}+` : "24/7"}
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    {appointmentCount > 10
                      ? "Appointments Booked"
                      : "AI Clinical Triage"}
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-teal-700">100%</p>
                  <p className="text-xs font-medium text-slate-500">
                    Conflict-Free Slots
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-3xl border border-teal-200/70 bg-white p-3 shadow-2xl shadow-teal-950/10">
                <div className="overflow-hidden rounded-2xl bg-teal-50/50">
                  <Image
                    src="/images/hero-care.jpg"
                    alt="MediBridge AI Doctors and Digital Healthcare Platform"
                    width={960}
                    height={540}
                    priority
                    className="h-auto w-full object-cover"
                  />
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/90 p-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
                      <CalendarCheck className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Instant Booking Pass
                      </p>
                      <p className="text-xs text-slate-500">
                        Unique MB code + NIC check
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/90 p-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-teal-400">
                      <ShieldCheck className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Enterprise Security
                      </p>
                      <p className="text-xs text-slate-500">
                        Encrypted JWT + Audit logs
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              Seamless Patient Journey
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              From symptoms to confirmed care in 3 simple steps
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((step) => (
              <article
                key={step.num}
                className="relative rounded-3xl border border-slate-200 bg-white p-7 shadow-xs"
              >
                <span className="font-mono text-3xl font-extrabold text-teal-600/30">
                  {step.num}
                </span>
                <h3 className="mt-3 text-lg font-bold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {step.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* SPECIALTIES HUB */}
        <section
          id="specialties"
          className="border-y border-slate-200/80 bg-white py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
                  Clinical Departments
                </p>
                <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                  Comprehensive care across core specialties
                </h2>
              </div>
              <Link
                href="/assistant"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:underline"
              >
                Not sure which specialist? Ask AI Triage
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {specialties.map((spec) => {
                const Icon = spec.icon;
                return (
                  <article
                    key={spec.name}
                    className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-slate-50/70 p-6 transition hover:border-teal-300 hover:bg-white hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-xs">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                          {spec.tag}
                        </span>
                      </div>
                      <h3 className="mt-5 text-lg font-bold text-slate-900">
                        {spec.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {spec.summary}
                      </p>
                    </div>
                    <Link
                      href="#doctors"
                      className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800"
                    >
                      Explore doctors
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* DOCTORS DIRECTORY */}
        <section id="doctors" className="bg-slate-100/70 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
                  SLMC-Verified Clinical Team
                </p>
                <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                  Choose your specialist &amp; book live
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Real-time schedule visibility for both clinic and online
                  telehealth visits.
                </p>
              </div>
              <Link
                href="/book"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700"
              >
                <CalendarCheck className="h-4 w-4" />
                Open Booking Scheduler
              </Link>
            </div>

            <DoctorDirectory doctors={doctors} />
          </div>
        </section>

        {/* AI TRIAGE + SECURITY SHOWCASE BANNER */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid overflow-hidden rounded-3xl bg-slate-950 text-white shadow-xl lg:grid-cols-12">
            <div className="p-8 sm:p-12 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
                <Bot className="h-3.5 w-3.5" />
                24/7 Server-Verified AI Clinical Triage
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Unsure whether to visit today or wait?
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Describe your symptoms to MediBridge AI before booking. Our
                server-side triage engine evaluates red-flag warnings, alerts
                emergency cases to dial <strong>1990 Suwa Seriya</strong>, and
                routes routine concerns straight to the right specialist.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/assistant"
                  className="inline-flex items-center gap-2 rounded-2xl bg-teal-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-teal-400"
                >
                  Launch AI Symptom Check
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/track"
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Track Existing Booking
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-center gap-4 border-t border-slate-800 bg-slate-900/70 p-8 lg:col-span-5 lg:border-t-0 lg:border-l">
              <h3 className="flex items-center gap-2 text-sm font-bold tracking-wider text-teal-300 uppercase">
                <Lock className="h-4 w-4" />
                Privacy &amp; Security Guarantees
              </h3>
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    Signed HTTP-only JWT sessions with instant password-reset
                    revocation
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    Strict role isolation between Patients, Doctors, and Clinic
                    Admins
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    Atomic PostgreSQL slot locks + tamper-proof server triage
                    logging
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    CSRF Origin enforcement, rate limiting, CSP &amp; security
                    audit trail
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* PATIENT & DOCTOR TESTIMONIALS */}
        <section className="border-y border-slate-200/80 bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
                Trusted Care Experience
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                Built for patients and clinicians alike
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <figure
                  key={t.name}
                  className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-slate-50/70 p-6"
                >
                  <blockquote className="text-sm leading-relaxed text-slate-700">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                  <figcaption className="mt-5 border-t border-slate-200/70 pt-4">
                    <p className="text-sm font-bold text-slate-900">{t.name}</p>
                    <p className="text-xs text-teal-700">{t.role}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              Help Center
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="mt-8">
            <FaqAccordion />
          </div>
        </section>

        {/* CONTACT & CLINIC INFO */}
        <section
          id="contact"
          className="border-t border-slate-200/80 bg-slate-100/70 py-16"
        >
          <div className="mx-auto grid max-w-7xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="space-y-6 lg:col-span-5">
              <div>
                <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
                  Colombo Care Desk
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                  Need help with a visit or clinic inquiry?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Our patient support coordinators are available seven days a
                  week for appointment assistance, online visit setup, and
                  specialist inquiries.
                </p>
              </div>

              <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Mail className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs text-slate-500">Support Email</p>
                    <p className="text-sm font-bold text-slate-900">
                      support@medibridgeai.com
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Phone className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs text-slate-500">Appointment Desk</p>
                    <p className="text-sm font-bold text-slate-900">
                      +94 77 123 4567
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Clock className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs text-slate-500">Clinic Hours</p>
                    <p className="text-sm font-bold text-slate-900">
                      Mon – Sun, 08:30 AM – 07:30 PM
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs text-slate-500">Main Clinic</p>
                    <p className="text-sm font-bold text-slate-900">
                      No. 42, Galle Road, Colombo 03
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3.5 border-t border-slate-100 pt-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Video className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs text-slate-500">Telehealth</p>
                    <p className="text-sm font-bold text-slate-900">
                      Island-wide online consultations
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ContactForm
                defaultName={user?.fullname ?? ""}
                defaultEmail={user?.email ?? ""}
              />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
