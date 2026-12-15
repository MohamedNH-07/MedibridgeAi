"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, ShieldAlert, ShieldCheck } from "lucide-react";

export function AdminSetupClient({
  requiresToken,
}: {
  requiresToken: boolean;
}) {
  const router = useRouter();
  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/admin-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullname,
          email,
          phone,
          password,
          confirmPassword,
          setupToken: requiresToken ? setupToken : undefined,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Admin setup failed.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error during setup.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2.5 text-white">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
          <Activity className="h-5 w-5" />
        </span>
        <span className="text-xl font-bold tracking-tight">
          MediBridge <span className="text-teal-400">AI</span>
        </span>
      </Link>

      <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900 p-8 text-white shadow-2xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          One-Time Initialization
        </div>
        <h1 className="mt-4 text-2xl font-bold">
          Create Initial Administrator
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          This setup screen locks permanently once the first administrator
          account is created.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-sm font-medium text-rose-200"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="setup-name"
              className="block text-sm font-medium text-slate-300"
            >
              Administrator Full Name
            </label>
            <input
              id="setup-name"
              type="text"
              required
              value={fullname}
              onChange={(e) => setFullname(e.target.value)}
              placeholder="Clinic Administrator"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="setup-email"
                className="block text-sm font-medium text-slate-300"
              >
                Admin Email
              </label>
              <input
                id="setup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@medibridgeai.com"
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="setup-phone"
                className="block text-sm font-medium text-slate-300"
              >
                Phone
              </label>
              <input
                id="setup-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+94 77 123 4567"
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="setup-password"
                className="block text-sm font-medium text-slate-300"
              >
                Strong Password
              </label>
              <input
                id="setup-password"
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8+ chars, mixed + symbol"
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="setup-confirm"
                className="block text-sm font-medium text-slate-300"
              >
                Confirm Password
              </label>
              <input
                id="setup-confirm"
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>

          {requiresToken && (
            <div>
              <label
                htmlFor="setup-token"
                className="block text-sm font-medium text-amber-300"
              >
                Deployment Setup Token (ADMIN_SETUP_TOKEN)
              </label>
              <input
                id="setup-token"
                type="password"
                required
                value={setupToken}
                onChange={(e) => setSetupToken(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-amber-500/40 bg-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-500 disabled:opacity-60"
          >
            {submitting ? "Creating Administrator..." : "Create Admin Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
