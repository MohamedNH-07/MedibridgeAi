"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Activity, Lock, ShieldCheck, Stethoscope } from "lucide-react";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next");
  const authNotice = searchParams.get("reason") === "auth";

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
        body: JSON.stringify({ email, password, portal: "patient" }),
      });

      const data = (await res.json()) as {
        user?: { role: string };
        error?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Sign in failed.");
        return;
      }

      // Open-redirect protection: only allow relative internal paths
      const safeNext =
        nextUrl && nextUrl.startsWith("/") && !nextUrl.startsWith("//")
          ? nextUrl
          : data.user?.role === "ADMIN"
            ? "/admin"
            : "/dashboard";

      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <Link
        href="/"
        className="mb-8 flex items-center gap-2.5 text-slate-900"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
          <Activity className="h-5 w-5" />
        </span>
        <span className="text-xl font-bold tracking-tight">
          MediBridge <span className="text-teal-600">AI</span>
        </span>
      </Link>

      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg md:grid-cols-5">
        <aside className="flex flex-col justify-between bg-slate-900 p-8 text-white md:col-span-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Patient Portal
            </span>
            <h1 className="mt-4 text-2xl font-bold">
              Welcome back to MediBridge AI
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Access your appointment history, book verified doctors, and track
              visit confirmations securely.
            </p>
          </div>

          <div className="mt-8 space-y-2.5 border-t border-slate-800 pt-6 text-xs text-slate-400">
            <p className="font-semibold tracking-wider text-slate-300 uppercase">
              Staff Portals
            </p>
            <Link
              href="/doctor/login"
              className="flex items-center gap-2 text-teal-300 hover:underline"
            >
              <Stethoscope className="h-3.5 w-3.5" />
              Sign in as a Doctor
            </Link>
            <Link
              href="/admin/login"
              className="flex items-center gap-2 text-slate-300 hover:text-white hover:underline"
            >
              <Lock className="h-3.5 w-3.5" />
              Sign in as an Administrator
            </Link>
          </div>
        </aside>

        <div className="p-8 sm:p-10 md:col-span-3">
          <h2 className="text-2xl font-bold text-slate-900">
            Sign in to your account
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Enter your registered email and password.
          </p>

          {authNotice && !error && (
            <div
              role="status"
              className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
            >
              Please sign in before booking or viewing appointments.
            </div>
          )}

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
                htmlFor="login-email"
                className="block text-sm font-medium text-slate-700"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to MediBridge AI?{" "}
            <Link
              href="/register"
              className="font-semibold text-teal-700 hover:underline"
            >
              Create a patient account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading sign-in...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
