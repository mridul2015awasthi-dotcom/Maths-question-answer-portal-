import { z } from "zod";

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "कृपया अपना पूरा नाम लिखें (कम से कम 2 अक्षर)")
    .max(80, "नाम 80 अक्षरों से छोटा रखें"),
  class_name: z.string().trim().min(1, "कृपया अपनी कक्षा चुनें").max(40),
  roll_no: z.string().trim().max(25).optional().default(""),
  phone: z
    .string()
    .trim()
    .transform(normalizeIndianPhone)
    .refine((v) => /^[6-9]\d{9}$/.test(v), {
      message: "कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें",
    }),
  email: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: "कृपया सही ईमेल पता दर्ज करें",
    }),
  password: z
    .string()
    .min(6, "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए")
    .max(72, "पासवर्ड बहुत लंबा है"),
});

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "कृपया मोबाइल नंबर या ईमेल दर्ज करें")
    .max(120),
  password: z.string().min(1, "कृपया पासवर्ड दर्ज करें").max(72),
  role: z.enum(["student", "teacher"]).optional(),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "नाम कम से कम 2 अक्षर का हो").max(80),
  class_name: z.string().trim().max(40).optional().default(""),
  roll_no: z.string().trim().max(25).optional().default(""),
  email: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: "सही ईमेल पता लिखें",
    }),
});

export const changePasswordSchema = z.object({
  current_password: z.string().min(1, "पुराना पासवर्ड दर्ज करें"),
  new_password: z
    .string()
    .min(6, "नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए")
    .max(72),
});

export const settingsUpdateSchema = z.object({
  school_name: z.string().trim().min(3).max(140),
  portal_title: z.string().trim().min(3).max(140),
  teacher_name: z.string().trim().min(2).max(100),
  teacher_whatsapp: z
    .string()
    .trim()
    .transform(normalizeIndianPhone)
    .refine((v) => /^[6-9]\d{9}$/.test(v), {
      message: "सही 10 अंकों का व्हाट्सएप नंबर लिखें",
    }),
  announcement_text: z.string().trim().max(400).optional().default(""),
});

export function buildWhatsAppUrl(phone: string, text: string): string {
  const normalized = normalizeIndianPhone(phone || "");
  const encoded = encodeURIComponent(text);
  if (normalized.length === 10) {
    return `https://wa.me/91${normalized}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function formatHindiDateTime(iso: string | Date): string {
  try {
    const d = typeof iso === "string" ? new Date(iso) : iso;
    return d.toLocaleString("hi-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return String(iso);
  }
}

export function isValidUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    id
  );
}
