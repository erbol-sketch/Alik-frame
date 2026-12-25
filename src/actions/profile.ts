"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getAuth, revokeUserSessions } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { logActivity } from "@/lib/activity";
import { formatRetry, hitRateLimit } from "@/lib/security/rate-limit";
import { changePasswordSchema, profileSchema } from "@/lib/validation/auth";
import { formToObject, zodFieldErrors, type FormState } from "@/lib/validation/form";

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const auth = await getAuth();
  if (!auth) return { error: "Требуется вход" };
  const parsed = profileSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error) };

  // Only whitelisted fields are written — role/status can never be changed from here.
  await db.user.update({
    where: { id: auth.user.id },
    data: { firstName: parsed.data.firstName, lastName: parsed.data.lastName },
  });
  await logActivity({ type: "PROFILE_UPDATED", actorId: auth.user.id, email: auth.user.email });
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Профиль сохранён" };
}

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const auth = await getAuth();
  if (!auth) return { error: "Требуется вход" };
  const parsed = changePasswordSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error) };

  const rl = await hitRateLimit(`change-pw:${auth.user.id}`, { limit: 5, windowMs: 15 * 60 * 1000 });
  if (!rl.allowed) return { error: `Слишком много попыток. Повторите через ${formatRetry(rl.retryAfterSec)}` };

  const user = await db.user.findUniqueOrThrow({ where: { id: auth.user.id }, select: { passwordHash: true } });
  if (!(await verifyPassword(user.passwordHash, parsed.data.currentPassword))) {
    return { fieldErrors: { currentPassword: "Неверный текущий пароль" } };
  }

  await db.user.update({ where: { id: auth.user.id }, data: { passwordHash: await hashPassword(parsed.data.password) } });
  const revoked = await revokeUserSessions(auth.user.id, auth.session.id);
  await logActivity({
    type: "PASSWORD_CHANGED",
    actorId: auth.user.id,
    email: auth.user.email,
    message: revoked ? `Завершено других сессий: ${revoked}` : undefined,
  });
  return { ok: true, message: "Пароль изменён. Остальные устройства вышли из аккаунта." };
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- signature required by useActionState
export async function revokeOtherSessionsAction(_prev: FormState): Promise<FormState> {
  const auth = await getAuth();
  if (!auth) return { error: "Требуется вход" };
  const count = await revokeUserSessions(auth.user.id, auth.session.id);
  await logActivity({ type: "SESSION_REVOKED", actorId: auth.user.id, email: auth.user.email, message: `Пользователь завершил другие сессии (${count})` });
  revalidatePath("/dashboard/settings");
  return { ok: true, message: count ? `Завершено сессий: ${count}` : "Других активных сессий нет" };
}
