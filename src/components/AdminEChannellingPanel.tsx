"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  ExternalLink,
  KeyRound,
  Link2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { formatTimestamp } from "@/lib/http";

export interface AdminChannelProvider {
  id: string;
  name: string;
  providerCode: string;
  hospitalName: string;
  hospitalCode: string;
  portalUrl: string;
  apiEndpoint: string | null;
  apiKeyHint: string | null;
  syncMode: string;
  channellingFeeLkr: number;
  isEnabled: boolean;
  lastSyncedAt: string | null;
  lastSyncStatus: string | null;
  mappingCount: number;
  appointmentCount: number;
}

export interface AdminChannelMapping {
  id: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialty: string;
  providerId: string;
  providerName: string;
  externalDoctorCode: string;
  hospitalBranch: string;
  consultationFeeLkr: number;
  sessionSchedule: string;
  externalBookingUrl: string | null;
  isActive: boolean;
}

interface AdminEChannellingPanelProps {
  providers: AdminChannelProvider[];
  mappings: AdminChannelMapping[];
  doctors: Array<{ id: string; fullname: string; specialty: string }>;
  onNotice: (notice: { type: "success" | "error"; text: string }) => void;
}

export function AdminEChannellingPanel({
  providers,
  mappings,
  doctors,
  onNotice,
}: AdminEChannellingPanelProps) {
  const router = useRouter();

  const [providerForm, setProviderForm] = useState({
    name: "",
    providerCode: "",
    hospitalName: "",
    hospitalCode: "",
    portalUrl: "https://www.echannelling.com",
    apiEndpoint: "",
    apiKey: "",
    syncMode: "HYBRID",
    channellingFeeLkr: "450",
  });
  const [creatingProvider, setCreatingProvider] = useState(false);

  const [mappingForm, setMappingForm] = useState({
    doctorId: doctors[0]?.id ?? "",
    providerId: providers[0]?.id ?? "",
    externalDoctorCode: "",
    hospitalBranch: "",
    consultationFeeLkr: "3500",
    sessionSchedule: "Mon, Wed • 04:30 PM",
    externalBookingUrl: "",
  });
  const [creatingMapping, setCreatingMapping] = useState(false);

  const [editingKeyFor, setEditingKeyFor] = useState<string | null>(null);
  const [keyDrafts, setKeyDrafts] = useState<
    Record<string, { apiEndpoint: string; apiKey: string; channellingFeeLkr: string; syncMode: string }>
  >({});
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleCreateProvider(e: React.FormEvent) {
    e.preventDefault();
    setCreatingProvider(true);
    try {
      const res = await fetch("/api/admin/echannelling/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...providerForm,
          channellingFeeLkr: Number(providerForm.channellingFeeLkr),
        }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        onNotice({
          type: "error",
          text: body.error ?? "Could not add eChannelling provider.",
        });
        return;
      }
      setProviderForm({
        name: "",
        providerCode: "",
        hospitalName: "",
        hospitalCode: "",
        portalUrl: "https://www.echannelling.com",
        apiEndpoint: "",
        apiKey: "",
        syncMode: "HYBRID",
        channellingFeeLkr: "450",
      });
      onNotice({
        type: "success",
        text: "Sri Lankan eChannelling provider connected and encrypted.",
      });
      router.refresh();
    } finally {
      setCreatingProvider(false);
    }
  }

  async function handleProviderAction(
    id: string,
    payload: Record<string, unknown>
  ) {
    setBusyId(id);
    try {
      const res = await fetch(
        `/api/admin/echannelling/providers/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const body = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        onNotice({
          type: "error",
          text: body.error ?? "Provider action failed.",
        });
        return;
      }
      onNotice({
        type: "success",
        text: body.message ?? "eChannelling provider updated.",
      });
      setEditingKeyFor(null);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteProvider(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(
        `/api/admin/echannelling/providers/${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        onNotice({ type: "error", text: "Could not remove provider." });
        return;
      }
      onNotice({ type: "success", text: "Provider removed." });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateMapping(e: React.FormEvent) {
    e.preventDefault();
    setCreatingMapping(true);
    try {
      const res = await fetch("/api/admin/echannelling/mappings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...mappingForm,
          consultationFeeLkr: Number(mappingForm.consultationFeeLkr),
        }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        onNotice({
          type: "error",
          text: body.error ?? "Could not link doctor to hospital channel.",
        });
        return;
      }
      setMappingForm((p) => ({
        ...p,
        externalDoctorCode: "",
        hospitalBranch: "",
        externalBookingUrl: "",
      }));
      onNotice({
        type: "success",
        text: "Doctor linked to Sri Lankan eChannelling hospital.",
      });
      router.refresh();
    } finally {
      setCreatingMapping(false);
    }
  }

  async function toggleMapping(id: string, isActive: boolean) {
    setBusyId(id);
    try {
      const res = await fetch(
        `/api/admin/echannelling/mappings/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive }),
        }
      );
      if (!res.ok) {
        onNotice({ type: "error", text: "Could not update mapping." });
        return;
      }
      onNotice({ type: "success", text: "Doctor channel mapping updated." });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function deleteMapping(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(
        `/api/admin/echannelling/mappings/${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        onNotice({ type: "error", text: "Could not delete mapping." });
        return;
      }
      onNotice({ type: "success", text: "Doctor channel mapping removed." });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header summary */}
      <div className="rounded-3xl border border-teal-200 bg-gradient-to-r from-teal-900 via-slate-900 to-slate-900 p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
              <Link2 className="h-3.5 w-3.5" />
              Sri Lanka eChannelling &amp; Doc990 Hub
            </span>
            <h2 className="mt-2.5 text-2xl font-extrabold">
              Connected Channelling Networks
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-300">
              Manage official Sri Lankan channelling networks (eChannelling PLC,
              Doc990, or direct hospital channels), encrypt partner API keys
              with AES-256-GCM, and map MediBridge doctors to hospital branches
              and LKR fees.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-800/80 px-4 py-3 text-xs">
            <p className="flex items-center gap-1.5 font-bold text-teal-300">
              <ShieldCheck className="h-4 w-4" />
              Encrypted &amp; SSRF-Protected
            </p>
            <p className="mt-1 text-slate-400">
              {providers.filter((p) => p.isEnabled).length} active networks •{" "}
              {mappings.filter((m) => m.isActive).length} doctor mappings
            </p>
          </div>
        </div>
      </div>

      {/* Existing Providers List */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          Configured Sri Lankan Channels ({providers.length})
        </h3>

        {providers.map((prov) => {
          const isEditing = editingKeyFor === prov.id;
          const draft = keyDrafts[prov.id] ?? {
            apiEndpoint: prov.apiEndpoint ?? "",
            apiKey: "",
            channellingFeeLkr: String(prov.channellingFeeLkr),
            syncMode: prov.syncMode,
          };

          return (
            <div
              key={prov.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-bold text-slate-900">
                      {prov.name}
                    </h4>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                      {prov.providerCode}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        prov.isEnabled
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {prov.isEnabled ? "Active" : "Paused"}
                    </span>
                    {prov.lastSyncStatus && (
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                        {prov.lastSyncStatus}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-slate-600">
                    {prov.hospitalName} • Hospital Code:{" "}
                    <strong className="font-mono text-slate-800">
                      {prov.hospitalCode}
                    </strong>
                  </p>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-slate-500">
                    <span>
                      Channelling Fee:{" "}
                      <strong className="text-slate-800">
                        LKR {prov.channellingFeeLkr.toLocaleString()}
                      </strong>
                    </span>
                    <span>
                      Mode: <strong className="text-slate-800">{prov.syncMode}</strong>
                    </span>
                    <span>
                      API Key:{" "}
                      <strong className="font-mono text-slate-800">
                        {prov.apiKeyHint ? `Encrypted (${prov.apiKeyHint})` : "Not set (Portal mode)"}
                      </strong>
                    </span>
                    <span>
                      {prov.mappingCount} doctors • {prov.appointmentCount} bookings
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    <a
                      href={prov.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                    >
                      {prov.portalUrl}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {prov.lastSyncedAt && (
                      <span className="text-slate-400">
                        Last verified: {formatTimestamp(prov.lastSyncedAt)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === prov.id}
                    onClick={() =>
                      void handleProviderAction(prov.id, { action: "sync" })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Test &amp; Sync
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingKeyFor(isEditing ? null : prov.id);
                      setKeyDrafts((p) => ({ ...p, [prov.id]: draft }));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Configure
                  </button>
                  <button
                    type="button"
                    disabled={busyId === prov.id}
                    onClick={() =>
                      void handleProviderAction(prov.id, {
                        action: "toggle",
                        isEnabled: !prov.isEnabled,
                      })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {prov.isEnabled ? "Pause" : "Enable"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === prov.id}
                    onClick={() => void handleDeleteProvider(prov.id)}
                    aria-label={`Remove ${prov.name}`}
                    className="rounded-xl border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {isEditing && (
                <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                  <input
                    type="url"
                    placeholder="Partner HTTPS API Endpoint (optional)"
                    value={draft.apiEndpoint}
                    onChange={(e) =>
                      setKeyDrafts((p) => ({
                        ...p,
                        [prov.id]: { ...draft, apiEndpoint: e.target.value },
                      }))
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="password"
                    placeholder="New Partner API Key (AES-256 encrypted)"
                    value={draft.apiKey}
                    onChange={(e) =>
                      setKeyDrafts((p) => ({
                        ...p,
                        [prov.id]: { ...draft, apiKey: e.target.value },
                      }))
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Channelling Fee (LKR)"
                    value={draft.channellingFeeLkr}
                    onChange={(e) =>
                      setKeyDrafts((p) => ({
                        ...p,
                        [prov.id]: {
                          ...draft,
                          channellingFeeLkr: e.target.value,
                        },
                      }))
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <select
                      value={draft.syncMode}
                      onChange={(e) =>
                        setKeyDrafts((p) => ({
                          ...p,
                          [prov.id]: { ...draft, syncMode: e.target.value },
                        }))
                      }
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    >
                      <option value="HYBRID">Hybrid</option>
                      <option value="PORTAL_LINK">Portal Link</option>
                      <option value="PARTNER_API">Partner API</option>
                    </select>
                    <button
                      type="button"
                      disabled={busyId === prov.id}
                      onClick={() =>
                        void handleProviderAction(prov.id, {
                          action: "update",
                          apiEndpoint: draft.apiEndpoint,
                          apiKey: draft.apiKey || undefined,
                          channellingFeeLkr: Number(draft.channellingFeeLkr),
                          syncMode: draft.syncMode,
                        })
                      }
                      className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add New Channel Provider Form */}
      <form
        onSubmit={handleCreateProvider}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Plus className="h-4 w-4 text-teal-600" />
          Connect Additional Sri Lankan Hospital / Channelling Channel
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Network Name (e.g. Durdans eChannel)"
            value={providerForm.name}
            onChange={(e) =>
              setProviderForm((p) => ({ ...p, name: e.target.value }))
            }
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Code slug (e.g. durdans-channel)"
            value={providerForm.providerCode}
            onChange={(e) =>
              setProviderForm((p) => ({
                ...p,
                providerCode: e.target.value.toLowerCase(),
              }))
            }
            className="rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm"
          />
          <input
            type="text"
            required
            placeholder="Hospital Group (e.g. Durdans Hospital)"
            value={providerForm.hospitalName}
            onChange={(e) =>
              setProviderForm((p) => ({ ...p, hospitalName: e.target.value }))
            }
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Hospital Code (e.g. DUR-COL-03)"
            value={providerForm.hospitalCode}
            onChange={(e) =>
              setProviderForm((p) => ({ ...p, hospitalCode: e.target.value }))
            }
            className="rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm"
          />
          <input
            type="url"
            required
            placeholder="Official HTTPS Portal URL"
            value={providerForm.portalUrl}
            onChange={(e) =>
              setProviderForm((p) => ({ ...p, portalUrl: e.target.value }))
            }
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            type="number"
            required
            min={0}
            placeholder="Channelling Fee (LKR)"
            value={providerForm.channellingFeeLkr}
            onChange={(e) =>
              setProviderForm((p) => ({
                ...p,
                channellingFeeLkr: e.target.value,
              }))
            }
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            type="url"
            placeholder="Partner API Endpoint (optional HTTPS)"
            value={providerForm.apiEndpoint}
            onChange={(e) =>
              setProviderForm((p) => ({ ...p, apiEndpoint: e.target.value }))
            }
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            type="password"
            placeholder="Partner API Key (optional, encrypted)"
            value={providerForm.apiKey}
            onChange={(e) =>
              setProviderForm((p) => ({ ...p, apiKey: e.target.value }))
            }
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <select
            value={providerForm.syncMode}
            onChange={(e) =>
              setProviderForm((p) => ({ ...p, syncMode: e.target.value }))
            }
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            <option value="HYBRID">Hybrid (Portal + Reference Sync)</option>
            <option value="PORTAL_LINK">Official Portal Redirect</option>
            <option value="PARTNER_API">Partner API Webhook</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={creatingProvider}
          className="mt-4 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
        >
          {creatingProvider ? "Connecting..." : "Connect Channel Network"}
        </button>
      </form>

      {/* Doctor <-> Hospital eChannelling Mapping */}
      <div className="space-y-4">
        <form
          onSubmit={handleCreateMapping}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Building2 className="h-4 w-4 text-teal-600" />
            Map Doctor to eChannelling Hospital Branch
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <select
              required
              value={mappingForm.doctorId}
              onChange={(e) =>
                setMappingForm((p) => ({ ...p, doctorId: e.target.value }))
              }
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fullname} ({d.specialty})
                </option>
              ))}
            </select>

            <select
              required
              value={mappingForm.providerId}
              onChange={(e) =>
                setMappingForm((p) => ({ ...p, providerId: e.target.value }))
              }
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              {providers.map((prov) => (
                <option key={prov.id} value={prov.id}>
                  {prov.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              required
              placeholder="eChannelling Doctor Code (e.g. ECH-SLMC-4190)"
              value={mappingForm.externalDoctorCode}
              onChange={(e) =>
                setMappingForm((p) => ({
                  ...p,
                  externalDoctorCode: e.target.value,
                }))
              }
              className="rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm"
            />

            <input
              type="text"
              required
              placeholder="Hospital Branch (e.g. Asiri Surgical, Colombo 05)"
              value={mappingForm.hospitalBranch}
              onChange={(e) =>
                setMappingForm((p) => ({
                  ...p,
                  hospitalBranch: e.target.value,
                }))
              }
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />

            <input
              type="number"
              required
              min={0}
              placeholder="Doctor Fee (LKR)"
              value={mappingForm.consultationFeeLkr}
              onChange={(e) =>
                setMappingForm((p) => ({
                  ...p,
                  consultationFeeLkr: e.target.value,
                }))
              }
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />

            <input
              type="text"
              required
              placeholder="Session Schedule (e.g. Tue, Thu • 05:00 PM)"
              value={mappingForm.sessionSchedule}
              onChange={(e) =>
                setMappingForm((p) => ({
                  ...p,
                  sessionSchedule: e.target.value,
                }))
              }
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={creatingMapping || providers.length === 0 || doctors.length === 0}
            className="mt-4 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {creatingMapping ? "Linking..." : "Link Doctor to Hospital"}
          </button>
        </form>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Channel &amp; Hospital</th>
                  <th className="px-4 py-3">Fee (LKR)</th>
                  <th className="px-4 py-3">Schedule</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mappings.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {m.doctorName}
                      </p>
                      <p className="font-mono text-xs text-teal-700">
                        {m.externalDoctorCode}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-800">
                        {m.providerName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {m.hospitalBranch}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-slate-900">
                      LKR {m.consultationFeeLkr.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {m.sessionSchedule}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === m.id}
                          onClick={() => void toggleMapping(m.id, !m.isActive)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            m.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {m.isActive ? "Active" : "Paused"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === m.id}
                          onClick={() => void deleteMapping(m.id)}
                          aria-label="Remove mapping"
                          className="rounded-lg border border-rose-200 bg-rose-50 p-1 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {mappings.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      No doctor eChannelling mappings configured yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
