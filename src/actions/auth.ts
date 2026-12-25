"use server";

import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { burnPasswordCheck, hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroyCurrentSession, getAuth, revokeUserSessions } from "@/lib/auth/session";
import { consumeAuthToken, issueAuthToken } from "@/lib/auth/tokens";
import { logActivity } from "@/lib/activity";
import { sendMail } from "@/lib/mail/mailer";
import { resetPasswordMail, verifyEmailMail } from "@/lib/mail/templates";
import { getRequestMeta } from "@/lib/security/request";
import { formatRetry, hitRateLimit, peekRateLimit, resetRateLimit } from "@/lib/security/rate-limit";
import { forgotSchema, loginSchema, registerSchema, resetSchema } from "@/lib/validation/auth";
import { formToObject, zodFieldErrors, type FormState, echoValues } from "@/lib/validation/form";
import { getSettings } from "@/services/settings";

const MIN = 60 * 1000;

function safeNext(next: unknown, fallback: string): string {
  return typeof next === "string" && /^\/(?!\/)[\w\-/?=&.]*$/.test(next) ? next : fallback;
}

async function sendVerification(user: { id: string; email: string; firstName: string }) {
  const token = await issueAuthToken(user.id, "EMAIL_VERIFY");
  await sendMail(verifyEmailMail(user.email, user.firstName, token));
}

// ─── Registration ─────────────────────────────────────────────

async function registerAction_impl(_: FormState, fd: FormData): Promise<FormState> {
  const meta = await getRequestMeta();
  const parsed = registerSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error) };

  const rl = await hitRateLimit(`register:${meta.ip ?? "unknown"}`, { limit: 5, windowMs: 60 * MIN });
  if (!rl.allowed) return { error: `Слишком много регистраций. Попробуйте через ${formatRetry(rl.retryAfterSec)}` };

  const { firstName, lastName, email, password } = parsed.data;
  let user;
  try {
    user = await db.user.create({
      data: { firstName, lastName, email, passwordHash: await hashPassword(password) },
      select: { id: true, email: true, firstName: true },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { fieldErrors: { email: "Пользователь с таким email уже зарегистрирован" } };
    }
    throw e;
  }

  await logActivity({ type: "REGISTER", actorId: user.id, email: user.email, request: meta });
  await sendVerification(user).catch((err) => console.error("[mail] verification failed", err));
  await createSession(user.id, meta);
  redirect("/dashboard?welcome=1");
}

// ─── Login ────────────────────────────────────────────────────

async function loginAction_impl(_: FormState, fd: FormData): Promise<FormState> {
  const meta = await getRequestMeta();
  const raw = formToObject(fd);
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error) };
  const { email, password } = parsed.data;
  const settings = await getSettings();

  const ipLimit = await hitRateLimit(`login-ip:${meta.ip ?? "unknown"}`, { limit: 30, windowMs: 15 * MIN });
  const emailKey = `login-email:${email}`;
  const emailLock = await peekRateLimit(emailKey);

  if (!ipLimit.allowed || !emailLock.allowed) {
    await logActivity({ type: "LOGIN_RATE_LIMITED", level: "WARNING", email, request: meta });
    const retry = Math.max(ipLimit.retryAfterSec, emailLock.retryAfterSec);
    return { error: `Слишком много попыток входа. Повторите через ${formatRetry(retry)}` };
  }

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true, status: true, blockedReason: true, role: true },
  });

  let valid = false;
  if (user) valid = await verifyPassword(user.passwordHash, password);
  else await burnPasswordCheck(password); // equal timing for unknown emails

  if (!user || !valid) {
    const res = await hitRateLimit(emailKey, {
      limit: settings.loginMaxAttempts,
      windowMs: settings.loginLockMinutes * MIN,
    });
    await logActivity({
      type: "LOGIN_FAILED",
      level: res.allowed ? "INFO" : "WARNING",
      targetUserId: user?.id,
      email,
      message: res.allowed ? undefined : "Email временно заблокирован после серии неудачных попыток",
      request: meta,
    });
    return { error: "Неверный email или пароль" };
  }

  await resetRateLimit(emailKey);

  if (user.status === "BLOCKED") {
    await logActivity({ type: "LOGIN_BLOCKED_USER", level: "WARNING", actorId: user.id, email, request: meta });
    return {
      error: `Аккаунт заблокирован администратором.${user.blockedReason ? ` Причина: ${user.blockedReason}` : ""}`,
    };
  }

  await createSession(user.id, meta);
  await logActivity({ type: "LOGIN_SUCCESS", actorId: user.id, email, request: meta });
  redirect(safeNext(raw.next, user.role === "ADMIN" ? "/admin" : "/dashboard"));
}

export async function logoutAction(): Promise<void> {
  const auth = await getAuth();
  await destroyCurrentSession();
  if (auth) await logActivity({ type: "LOGOUT", actorId: auth.user.id, email: auth.user.email });
  redirect("/login");
}

// ─── Password recovery ────────────────────────────────────────

async function forgotPasswordAction_impl(_: FormState, fd: FormData): Promise<FormState> {
  const meta = await getRequestMeta();
  const parsed = forgotSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error) };
  const { email } = parsed.data;

  const okMessage = "Если такой аккаунт существует, мы отправили письмо со ссылкой для восстановления.";
  const [ipRl, emailRl] = await Promise.all([
    hitRateLimit(`forgot-ip:${meta.ip ?? "unknown"}`, { limit: 10, windowMs: 60 * MIN }),
    hitRateLimit(`forgot-email:${email}`, { limit: 3, windowMs: 60 * MIN }),
  ]);
  if (!ipRl.allowed) return { error: `Слишком много запросов. Повторите через ${formatRetry(ipRl.retryAfterSec)}` };
  // Same answer whether or not the account exists (no user enumeration).
  if (!emailRl.allowed) return { ok: true, message: okMessage };

  const user = await db.user.findUnique({ where: { email }, select: { id: true, firstName: true, status: true } });
  if (user && user.status === "ACTIVE") {
    const token = await issueAuthToken(user.id, "PASSWORD_RESET");
    await sendMail(resetPasswordMail(email, user.firstName, token)).catch((e) => console.error("[mail]", e));
    await logActivity({ type: "PASSWORD_RESET_REQUESTED", actorId: user.id, email, request: meta });
  }
  return { ok: true, message: okMessage };
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const meta = await getRequestMeta();
  const parsed = resetSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error) };

  const userId = await consumeAuthToken(parsed.data.token, "PASSWORD_RESET");
  if (!userId) return { error: "Ссылка недействительна или устарела. Запросите восстановление заново." };

  const user = await db.user.update({
    where: { id: userId },
    // Owning the mailbox proves the email too.
    data: { passwordHash: await hashPassword(parsed.data.password), emailVerifiedAt: new Date() },
    select: { email: true },
  });
  await revokeUserSessions(userId);
  await logActivity({ type: "PASSWORD_RESET_COMPLETED", actorId: userId, email: user.email, request: meta });
  return { ok: true, message: "Пароль изменён. Войдите с новым паролем." };
}

// ─── Email verification ───────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- signature required by useActionState
export async function resendVerificationAction(_prev: FormState): Promise<FormState> {
  const auth = await getAuth();
  if (!auth) return { error: "Требуется вход" };
  if (auth.user.emailVerifiedAt) return { ok: true, message: "Email уже подтверждён" };

  const rl = await hitRateLimit(`verify-resend:${auth.user.id}`, { limit: 3, windowMs: 60 * MIN });
  if (!rl.allowed) return { error: `Письмо уже отправлено. Повторите через ${formatRetry(rl.retryAfterSec)}` };

  await sendVerification(auth.user);
  return { ok: true, message: `Письмо отправлено на ${auth.user.email}` };
}

export async function registerAction(prev: FormState, fd: FormData): Promise<FormState> {
  const res = await registerAction_impl(prev, fd);
  return res.ok ? res : { ...res, values: echoValues(fd) };
}

export async function loginAction(prev: FormState, fd: FormData): Promise<FormState> {
  const res = await loginAction_impl(prev, fd);
  return res.ok ? res : { ...res, values: echoValues(fd) };
}

export async function forgotPasswordAction(prev: FormState, fd: FormData): Promise<FormState> {
  const res = await forgotPasswordAction_impl(prev, fd);
  return res.ok ? res : { ...res, values: echoValues(fd) };
}
