"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  CalendarPlus,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { UrgencyBadge } from "@/components/StatusBadge";

interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  sourceSymptom?: string;
  urgency?: string;
  recommendedSpecialty?: string | null;
  engine?: string;
}

const QUICK_PROMPTS = [
  { label: "Fever & sore throat", text: "I have fever and sore throat for 2 days" },
  { label: "Chest pain", text: "I have chest pain and tightness" },
  { label: "Skin rash & itching", text: "I have a red skin rash and itching on my arms" },
  { label: "Severe headache", text: "I have a strong headache since this morning" },
  { label: "Child fever", text: "My child has a fever and cough since last night" },
  { label: "Stomach pain", text: "I have abdominal discomfort and nausea after meals" },
];

export function AssistantClient({
  doctorSpecialtyIds,
}: {
  doctorSpecialtyIds: Record<string, string>;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "Hello! Describe your symptoms, how long they have lasted, and their severity. I provide immediate general guidance, detect emergency red flags, and route you directly to the right clinic specialist.",
      urgency: "SELF_CARE",
    },
  ]);
  const [severity, setSeverity] = useState<"Mild" | "Moderate" | "Severe">(
    "Moderate"
  );
  const [input, setInput] = useState("");
  const [sessionToken, setSessionToken] = useState<string | undefined>(
    undefined
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const msgCounterRef = useRef(1);

  const hasEmergency = messages.some((m) => m.urgency === "EMERGENCY");

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const fullPrompt = `${trimmed} (Severity: ${severity})`;

    setError(null);
    const userMsgId = `u-${msgCounterRef.current++}`;
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, sender: "user", text: fullPrompt },
    ]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: fullPrompt, sessionToken }),
      });

      const data = (await res.json()) as {
        reply?: string;
        urgency?: string;
        recommendedSpecialty?: string | null;
        engine?: string;
        sessionToken?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Assistant could not reply right now.");
        return;
      }

      if (data.sessionToken) {
        setSessionToken(data.sessionToken);
      }

      const botMsgId = `b-${msgCounterRef.current++}`;
      setMessages((prev) => [
        ...prev,
        {
          id: botMsgId,
          sender: "bot",
          text: data.reply ?? "Please consult a doctor if symptoms persist.",
          sourceSymptom: trimmed,
          urgency: data.urgency,
          recommendedSpecialty: data.recommendedSpecialty,
          engine: data.engine,
        },
      ]);

      setTimeout(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: "smooth",
        });
      }, 50);
    } catch {
      setError("Network error while reaching the assistant.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left guidance column */}
      <div className="space-y-6 lg:col-span-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
            <Sparkles className="h-3.5 w-3.5" />
            Server-Verified Triage Engine
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            Prepare your symptoms before care
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Select your symptom severity and describe how you feel. Responses
            are computed securely on the server and linked straight to live
            specialist booking.
          </p>
        </div>

        {/* Severity Selector */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            Current Severity
          </p>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {(["Mild", "Moderate", "Severe"] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setSeverity(level)}
                className={`rounded-xl py-2 text-xs font-bold transition ${
                  severity === level
                    ? level === "Severe"
                      ? "bg-rose-600 text-white"
                      : "bg-teal-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            Quick Symptom Prompts
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => void sendPrompt(item.text)}
                disabled={loading}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-teal-500 hover:bg-teal-50 hover:text-teal-800 disabled:opacity-50"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-center gap-2 font-bold">
            <ShieldAlert className="h-4 w-4 text-amber-700" />
            Medical Safety Notice
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-800">
            This assistant provides general triage guidance only and is{" "}
            <strong>not</strong> a medical diagnosis. For chest pain, breathing
            difficulty, heavy bleeding, or stroke symptoms, dial{" "}
            <strong>1990 (Suwa Seriya)</strong> immediately.
          </p>
        </div>
      </div>

      {/* Right chat panel */}
      <div className="lg:col-span-8">
        {hasEmergency && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-600 p-4 text-white shadow-md"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="text-sm">
              <p className="font-bold">Emergency Symptoms Detected</p>
              <p className="mt-0.5 text-rose-50">
                Please call <strong>1990 (Suwa Seriya Ambulance)</strong> or go
                to the nearest hospital emergency unit immediately.
              </p>
            </div>
          </div>
        )}

        <div className="flex h-[580px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600">
                <Bot className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold">MediBridge AI Assistant</p>
                <p className="text-xs text-slate-400">
                  Real-time symptom triage &amp; specialist routing
                </p>
              </div>
            </div>
            <Link
              href="/book"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-teal-500"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Book Care
            </Link>
          </div>

          <div
            ref={scrollRef}
            className="flex-1 space-y-4 overflow-y-auto p-5"
          >
            {messages.map((msg) => {
              const matchedDoctorId = msg.recommendedSpecialty
                ? doctorSpecialtyIds[msg.recommendedSpecialty]
                : undefined;

              const bookParams = new URLSearchParams();
              if (matchedDoctorId) bookParams.set("doctorId", matchedDoctorId);
              if (msg.sourceSymptom) bookParams.set("reason", msg.sourceSymptom);
              const bookHref = `/book${bookParams.toString() ? `?${bookParams.toString()}` : ""}`;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.sender === "user"
                        ? "rounded-br-sm bg-teal-600 text-white"
                        : msg.urgency === "EMERGENCY"
                          ? "rounded-bl-sm border border-rose-200 bg-rose-50 text-rose-950"
                          : "rounded-bl-sm border border-slate-200 bg-slate-50 text-slate-800"
                    }`}
                  >
                    {msg.sender === "bot" &&
                      msg.urgency &&
                      msg.id !== "welcome" && (
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <UrgencyBadge urgency={msg.urgency} />
                          {msg.recommendedSpecialty && (
                            <span className="text-xs font-semibold text-slate-500">
                              Suggested: {msg.recommendedSpecialty}
                            </span>
                          )}
                        </div>
                      )}
                    <p>{msg.text}</p>

                    {msg.sender === "bot" &&
                      msg.recommendedSpecialty &&
                      msg.urgency !== "EMERGENCY" && (
                        <div className="mt-3 border-t border-slate-200/80 pt-2.5">
                          <Link
                            href={bookHref}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 transition hover:bg-teal-100"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                            Book {msg.recommendedSpecialty} with these symptoms
                          </Link>
                        </div>
                      )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
                  Reviewing symptoms safely...
                </div>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="border-t border-rose-200 bg-rose-50 px-5 py-2 text-xs font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrompt(input);
            }}
            className="flex gap-2 border-t border-slate-200 bg-slate-50 p-3.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your symptoms, duration, and any existing conditions..."
              maxLength={1500}
              required
              disabled={loading}
              className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
