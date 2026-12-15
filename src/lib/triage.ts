import { generateText } from "ai";

export type TriageUrgency = "EMERGENCY" | "URGENT" | "ROUTINE" | "SELF_CARE";

export interface TriageResult {
  reply: string;
  urgency: TriageUrgency;
  recommendedSpecialty: string | null;
  engine: "clinical-rules" | "ai-gateway";
  disclaimer: string;
}

const MEDICAL_DISCLAIMER =
  "General health guidance only — not a medical diagnosis. If symptoms are severe or worsening, seek immediate medical attention.";

const EMERGENCY_PATTERNS: RegExp[] = [
  /\bchest\s*pain\b/i,
  /\bchest\s*tightness\b/i,
  /\bdifficulty\s*breathing\b/i,
  /\bshort(ness)?\s*of\s*breath\b/i,
  /\bcan'?t\s*breathe\b/i,
  /\bsevere\s*bleeding\b/i,
  /\bfaint(ing|ed)?\b/i,
  /\bunconscious\b/i,
  /\bstroke\b/i,
  /\bslurred\s*speech\b/i,
  /\bfacial\s*droop\b/i,
  /\bseizure\b/i,
  /\bthroat\s*swelling\b/i,
  /\banaphylaxis\b/i,
  /\bsuicid(e|al)\b/i,
  /\bself[- ]?harm\b/i,
  /\boverdose\b/i,
];

interface ClinicalRule {
  keywords: RegExp[];
  urgency: TriageUrgency;
  specialty: string;
  reply: string;
}

const CLINICAL_RULES: ClinicalRule[] = [
  {
    keywords: [
      /\bheart\b/i,
      /\bpalpitations?\b/i,
      /\bhigh\s*blood\s*pressure\b/i,
      /\bhypertension\b/i,
      /\birregular\s*heartbeat\b/i,
    ],
    urgency: "URGENT",
    specialty: "Cardiologist",
    reply:
      "Heart-related symptoms such as palpitations or elevated blood pressure should be evaluated promptly. Rest calmly, avoid caffeine or exertion, and record your pulse or blood pressure reading if available. If you experience chest pain, dizziness, or shortness of breath, seek emergency care immediately. Otherwise, book an appointment with our Cardiologist.",
  },
  {
    keywords: [
      /\brash\b/i,
      /\bitch(ing|y)?\b/i,
      /\beczema\b/i,
      /\bhives\b/i,
      /\bacne\b/i,
      /\bskin\b/i,
      /\ballerg(y|ic)\b/i,
    ],
    urgency: "ROUTINE",
    specialty: "Dermatologist",
    reply:
      "For skin rashes, itching, or irritation, avoid scratching and note any new foods, medications, soaps, or skincare products introduced recently. Keep the area clean and cool. Seek urgent care if swelling spreads to your lips, face, or throat, or if a high fever develops. For persistent or spreading skin issues, book a consultation with our Dermatologist.",
  },
  {
    keywords: [
      /\bchild\b/i,
      /\bbaby\b/i,
      /\binfant\b/i,
      /\btoddler\b/i,
      /\bpediatric\b/i,
      /\bmy\s*(son|daughter|kid)\b/i,
    ],
    urgency: "URGENT",
    specialty: "Pediatrician",
    reply:
      "Children's symptoms can change quickly. Keep your child hydrated, monitor their temperature and breathing, and avoid giving adult medications without medical advice. Seek immediate care if there is fast breathing, refusal to drink fluids, extreme drowsiness, or a persistent high fever. You can schedule a visit with our Pediatrician for a full assessment.",
  },
  {
    keywords: [
      /\bfever\b/i,
      /\bcough\b/i,
      /\bsore\s*throat\b/i,
      /\bcold\b/i,
      /\bflu\b/i,
      /\bchills\b/i,
      /\bbody\s*ache\b/i,
    ],
    urgency: "ROUTINE",
    specialty: "General Physician",
    reply:
      "For fever, cough, or sore throat, prioritize rest, drink plenty of fluids, and monitor your temperature every few hours. Book a General Physician visit if the fever exceeds 39°C (102°F), lasts more than 2–3 days, or worsens. Seek urgent care immediately if you develop breathing difficulty, confusion, or persistent chest discomfort.",
  },
  {
    keywords: [
      /\bheadache\b/i,
      /\bmigraine\b/i,
      /\bdizz(y|iness)\b/i,
      /\bvertigo\b/i,
    ],
    urgency: "ROUTINE",
    specialty: "General Physician",
    reply:
      "For headaches or migraines, rest in a quiet, dimly lit room, stay well hydrated, and track potential triggers such as sleep loss, screen strain, or skipped meals. Seek emergency medical care if the headache is sudden and severe ('thunderclap'), follows a head injury, or comes with stiff neck, fever, vision loss, or weakness.",
  },
  {
    keywords: [
      /\bstomach\b/i,
      /\babdominal\b/i,
      /\bnausea\b/i,
      /\bvomit(ing)?\b/i,
      /\bdiarrh(ea|oea)\b/i,
      /\bacid\s*reflux\b/i,
      /\bgastritis\b/i,
    ],
    urgency: "ROUTINE",
    specialty: "General Physician",
    reply:
      "For stomach pain, nausea, or digestive upset, take small sips of water or oral rehydration solution and stick to bland foods. Seek prompt medical attention if pain is severe or localized to the lower right abdomen, if you cannot keep fluids down for 24 hours, or if there is blood in stool or vomit. A General Physician can help evaluate ongoing symptoms.",
  },
];

export function evaluateClinicalRules(message: string): TriageResult {
  const isEmergency = EMERGENCY_PATTERNS.some((pattern) =>
    pattern.test(message)
  );

  if (isEmergency) {
    return {
      reply:
        "URGENT SAFETY ALERT: These symptoms can indicate a medical emergency. Please call emergency services immediately (in Sri Lanka, dial 1990 Suwa Seriya Ambulance) or go to the nearest hospital emergency unit right away. Do not wait for a scheduled appointment.",
      urgency: "EMERGENCY",
      recommendedSpecialty: "Cardiologist",
      engine: "clinical-rules",
      disclaimer: MEDICAL_DISCLAIMER,
    };
  }

  for (const rule of CLINICAL_RULES) {
    if (rule.keywords.some((pattern) => pattern.test(message))) {
      return {
        reply: rule.reply,
        urgency: rule.urgency,
        recommendedSpecialty: rule.specialty,
        engine: "clinical-rules",
        disclaimer: MEDICAL_DISCLAIMER,
      };
    }
  }

  return {
    reply:
      "Thank you for sharing your symptoms. Please monitor how they change over the next 24 hours, stay hydrated, and note their duration, severity, any current medications, and existing health conditions. If symptoms persist, worsen, or concern you, book a consultation with a General Physician so a verified doctor can evaluate you properly.",
    urgency: "SELF_CARE",
    recommendedSpecialty: "General Physician",
    engine: "clinical-rules",
    disclaimer: MEDICAL_DISCLAIMER,
  };
}

export async function runMedicalTriage(message: string): Promise<TriageResult> {
  const baseline = evaluateClinicalRules(message);

  // Never downgrade or delay emergency alerts with external network calls.
  if (baseline.urgency === "EMERGENCY") {
    return baseline;
  }

  const gatewayKey = process.env.AI_GATEWAY_API_KEY?.trim();
  if (!gatewayKey) {
    return baseline;
  }

  try {
    const model = process.env.AI_TRIAGE_MODEL?.trim() || "openai/gpt-4o-mini";
    const { text } = await generateText({
      model,
      system: [
        "You are MediBridge AI, a clinical intake & symptom triage assistant for a healthcare appointment portal in Sri Lanka.",
        "Give clear, calm, concise general health guidance (3-5 sentences max).",
        "Never diagnose diseases or prescribe specific medication dosages.",
        "Always mention red-flag signs that require emergency care (1990 Suwa Seriya in Sri Lanka).",
        "Suggest which clinic specialty fits best among: General Physician, Cardiologist, Dermatologist, Pediatrician.",
      ].join(" "),
      prompt: `Patient symptom description: ${message}`,
      abortSignal: AbortSignal.timeout(8000),
    });

    const trimmed = text.trim();
    if (trimmed.length >= 20) {
      return {
        ...baseline,
        reply: trimmed,
        engine: "ai-gateway",
      };
    }
  } catch (err) {
    console.error("[MediBridge Triage] AI Gateway fallback triggered:", err);
  }

  return baseline;
}
