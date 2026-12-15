"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, Stethoscope } from "lucide-react";

export default function DoctorLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, portal: "doctor" }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Invalid doctor credentials.");
        return;
      }

      router.push("/doctor");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2.5 text-slate-900">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
          <Activity className="h-5 w-5" />
        </span>
        <span className="text-xl font-bold tracking-tight">
          MediBridge <span className="text-teal-600">AI</span>
        </span>
      </Link>

      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-lg">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
          <Stethoscope className="h-3.5 w-3.5" />
          Clinician Workspace
        </div>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          Doctor Portal Login
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Sign in with your clinic doctor credentials to manage assigned
          appointments.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="doc-email"
              className="block text-sm font-medium text-slate-700"
            >
              Doctor Email
            </label>
            <input
              id="doc-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="doctor@medibridgeai.local"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="doc-password"
              className="block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <input
              id="doc-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign In to Doctor Panel"}
          </button>
        </form>

        <div className="mt-6 flex justify-between text-xs text-slate-500">
          <Link href="/login" className="hover:text-teal-700 hover:underline">
            Patient Login
          </Link>
          <Link href="/admin/login" className="hover:text-teal-700 hover:underline">
            Admin Login
          </Link>
        </div>
      </div>
    </div>
  );
}
