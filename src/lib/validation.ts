import { z } from "zod";

export const VISIT_TYPES = [
  "CLINIC_VISIT",
  "ONLINE_CONSULTATION",
  "FOLLOW_UP",
] as const;

export type VisitTypeValue = (typeof VISIT_TYPES)[number];

export const VISIT_TYPE_LABELS: Record<VisitTypeValue, string> = {
  CLINIC_VISIT: "Clinic visit",
  ONLINE_CONSULTATION: "Online consultation",
  FOLLOW_UP: "Follow-up",
};

export const APPOINTMENT_STATUSES = [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
] as const;

export type AppointmentStatusValue = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatusValue, string> = {
  PENDING_CONFIRMATION: "Pending confirmation",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export function sanitizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

export function normalizeNic(nic: string): string {
  return nic.replace(/[\s-]/g, "").toUpperCase();
}

export const emailSchema = z
  .string()
  .trim()
  .min(5, "Enter a valid email address.")
  .max(190, "Email address is too long.")
  .email("Enter a valid email address.")
  .transform((v) => v.toLowerCase());

export const phoneSchema = z
  .string()
  .trim()
  .transform(sanitizePhone)
  .refine((v) => /^\+?[0-9]{7,15}$/.test(v), {
    message: "Enter a valid phone number (7–15 digits).",
  });

export const nicSchema = z
  .string()
  .trim()
  .transform(normalizeNic)
  .refine((v) => /^([0-9]{9}[VX]|[0-9]{12})$/.test(v), {
    message:
      "Enter a valid Sri Lankan NIC (9 digits + V/X, or 12 digits).",
  });

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must not exceed 72 characters.")
  .refine((v) => /[a-z]/.test(v), {
    message: "Password must include at least one lowercase letter.",
  })
  .refine((v) => /[A-Z]/.test(v), {
    message: "Password must include at least one uppercase letter.",
  })
  .refine((v) => /[0-9]/.test(v), {
    message: "Password must include at least one number.",
  })
  .refine((v) => /[^A-Za-z0-9]/.test(v), {
    message: "Password must include at least one special character.",
  });

export const registerSchema = z
  .object({
    fullname: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(120, "Full name is too long."),
    email: emailSchema,
    phone: phoneSchema,
    password: strongPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Password is required.")
    .max(72, "Invalid credentials."),
});

export const adminSetupSchema = z
  .object({
    fullname: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(120, "Full name is too long."),
    email: emailSchema,
    phone: phoneSchema,
    password: strongPasswordSchema,
    confirmPassword: z.string(),
    setupToken: z.string().trim().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const CHANNEL_SYNC_MODES = [
  "PORTAL_LINK",
  "PARTNER_API",
  "HYBRID",
] as const;

export const CHANNEL_SYNC_STATUSES = [
  "LOCAL_ONLY",
  "PENDING_SYNC",
  "SYNCED",
  "SYNC_FAILED",
] as const;

export const createAppointmentSchema = z.object({
  doctorId: z.string().trim().min(1, "Select a doctor."),
  patientName: z
    .string()
    .trim()
    .min(2, "Patient name is required.")
    .max(120, "Patient name is too long."),
  email: emailSchema,
  phone: phoneSchema,
  nic: nicSchema,
  appointmentDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid appointment date.")
    .refine(
      (dateStr) => {
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, "0");
        const dd = String(today.getDate()).padStart(2, "0");
        const todayStr = `${yyyy}-${mm}-${dd}`;
        return dateStr >= todayStr;
      },
      { message: "Choose today or a future appointment date." }
    ),
  appointmentTime: z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a valid preferred time."),
  visitType: z.enum(VISIT_TYPES, {
    message: "Choose a valid visit type.",
  }),
  reason: z
    .string()
    .trim()
    .min(5, "Briefly describe the reason for visit (at least 5 characters).")
    .max(1000, "Reason for visit is too long."),
  channelMappingId: z.string().trim().max(100).optional(),
  externalChannelRef: z
    .string()
    .trim()
    .max(64, "eChannelling reference is too long.")
    .regex(
      /^[A-Za-z0-9/_-]*$/,
      "Reference may only contain letters, numbers, dashes, or slashes."
    )
    .optional(),
});

export const updateAppointmentStatusSchema = z.object({
  status: z
    .enum(APPOINTMENT_STATUSES, {
      message: "Choose a valid appointment status.",
    })
    .optional(),
  externalChannelRef: z
    .string()
    .trim()
    .max(64)
    .regex(/^[A-Za-z0-9/_-]*$/, "Invalid eChannelling reference format.")
    .optional(),
  channelSyncStatus: z.enum(CHANNEL_SYNC_STATUSES).optional(),
});

export const createChannelProviderSchema = z.object({
  name: z.string().trim().min(2, "Provider name is required.").max(120),
  providerCode: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Provider code is required.")
    .max(40)
    .regex(
      /^[a-z0-9-]+$/,
      "Provider code may only contain lowercase letters, numbers, and hyphens."
    ),
  hospitalName: z.string().trim().min(2, "Hospital name is required.").max(140),
  hospitalCode: z.string().trim().min(2, "Hospital code is required.").max(60),
  portalUrl: z.string().trim().min(8, "Valid HTTPS portal URL is required.").max(300),
  apiEndpoint: z.string().trim().max(300).optional(),
  apiKey: z.string().trim().max(256).optional(),
  syncMode: z.enum(CHANNEL_SYNC_MODES).default("HYBRID"),
  channellingFeeLkr: z.coerce
    .number()
    .int()
    .min(0, "Fee cannot be negative.")
    .max(100000),
});

export const createChannelMappingSchema = z.object({
  doctorId: z.string().trim().min(1, "Select a doctor."),
  providerId: z.string().trim().min(1, "Select an eChannelling provider."),
  externalDoctorCode: z
    .string()
    .trim()
    .min(2, "External doctor / SLMC channel code is required.")
    .max(60),
  hospitalBranch: z
    .string()
    .trim()
    .min(2, "Hospital branch is required.")
    .max(140),
  consultationFeeLkr: z.coerce
    .number()
    .int()
    .min(0, "Fee cannot be negative.")
    .max(250000),
  sessionSchedule: z
    .string()
    .trim()
    .min(3, "Session schedule is required.")
    .max(140),
  externalBookingUrl: z.string().trim().max(300).optional(),
});

export const contactMessageSchema = z.object({
  fullname: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(120, "Name is too long."),
  email: emailSchema,
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(2000, "Message must not exceed 2000 characters."),
});

export const assistantPromptSchema = z.object({
  message: z
    .string()
    .trim()
    .min(2, "Please describe your symptoms.")
    .max(1500, "Message is too long (max 1500 characters)."),
  sessionToken: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{12,128}$/)
    .optional(),
});

export const createDoctorSchema = z.object({
  fullname: z
    .string()
    .trim()
    .min(3, "Doctor name is required.")
    .max(120, "Doctor name is too long."),
  email: emailSchema,
  phone: phoneSchema,
  specialty: z
    .string()
    .trim()
    .min(2, "Specialty is required.")
    .max(100, "Specialty is too long."),
  availableDays: z
    .string()
    .trim()
    .min(3, "Available days are required.")
    .max(120, "Available days text is too long."),
  password: strongPasswordSchema,
});

export const updateDoctorSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("status"),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal("password"),
    password: strongPasswordSchema,
  }),
]);

export function formatZodError(error: z.ZodError): string {
  const first = error.issues[0];
  return first?.message ?? "Please check your input and try again.";
}
