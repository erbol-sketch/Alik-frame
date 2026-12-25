import { z } from "zod";

const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const courseSchema = z.object({
  title: z.string().trim().min(2, "Минимум 2 символа").max(120),
  subtitle: z.string().trim().max(200).optional().transform((v) => v || null),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(80)
    .regex(/^[a-z0-9-]*$/, "Только латиница, цифры и дефис")
    .optional(),
  description: z.string().trim().max(5000).default(""),
  price: z.coerce.number().min(0, "Цена не может быть отрицательной").max(100_000_000),
  currency: z.enum(["KZT", "RUB", "USD", "EUR"]).default("KZT"),
  isPublished: checkbox,
});

export const lessonSchema = z.object({
  title: z.string().trim().min(2, "Минимум 2 символа").max(160),
  description: z.string().trim().max(5000).default(""),
  durationMin: z.coerce.number().int().min(0).max(600).default(0),
  durationSec: z.coerce.number().int().min(0).max(59).default(0),
  isOpen: checkbox,
  isFree: checkbox,
});

export const lessonPasswordSchema = z.object({
  password: z.string().min(4, "Минимум 4 символа").max(64, "Максимум 64 символа"),
});

export const blockSchema = z.object({
  reason: z.string().trim().max(300).optional().transform((v) => v || null),
});

export const settingsSchema = z.object({
  maxSessionsPerUser: z.coerce.number().int().min(1).max(20),
  lessonPasswordAttempts: z.coerce.number().int().min(1).max(50),
  lessonLockMinutes: z.coerce.number().int().min(1).max(1440),
  loginMaxAttempts: z.coerce.number().int().min(3).max(50),
  loginLockMinutes: z.coerce.number().int().min(1).max(1440),
  requireEmailVerified: checkbox,
});

export const idSchema = z.string().min(1).max(40);
