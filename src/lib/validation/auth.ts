import { z } from "zod";

const name = z
  .string()
  .trim()
  .min(1, "Обязательное поле")
  .max(60, "Слишком длинное значение")
  .regex(/^[\p{L}\s'-]+$/u, "Только буквы, пробел, дефис");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Слишком длинный email")
  .email("Введите корректный email");

export const passwordSchema = z
  .string()
  .min(8, "Минимум 8 символов")
  .max(128, "Максимум 128 символов")
  .regex(/[A-Za-zА-Яа-яЁё]/, "Пароль должен содержать букву")
  .regex(/\d/, "Пароль должен содержать цифру");

export const registerSchema = z
  .object({
    firstName: name,
    lastName: name,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Пароли не совпадают",
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Введите пароль").max(128),
});

export const forgotSchema = z.object({ email: emailSchema });

export const resetSchema = z
  .object({ token: z.string().min(10).max(200), password: passwordSchema, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Пароли не совпадают" });

export const profileSchema = z.object({ firstName: name, lastName: name });

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1, "Введите текущий пароль"), password: passwordSchema, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Пароли не совпадают" });
