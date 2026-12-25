"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { settingsSchema } from "@/lib/validation/admin";
import { formToObject, zodFieldErrors, type FormState, echoValues } from "@/lib/validation/form";
import { withAdmin } from "./_shared";

async function saveSettingsAction_impl(_: FormState, fd: FormData): Promise<FormState> {
  return withAdmin(async (auth) => {
    const parsed = settingsSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error) };
    await db.appSettings.upsert({ where: { id: 1 }, create: { id: 1, ...parsed.data }, update: parsed.data });
    await logActivity({ type: "SETTINGS_UPDATED", actorId: auth.user.id, message: "Изменены правила безопасности платформы", meta: parsed.data });
    revalidatePath("/admin/settings");
    return { ok: true, message: "Настройки сохранены" };
  });
}

export async function saveSettingsAction(prev: FormState, fd: FormData): Promise<FormState> {
  const res = await saveSettingsAction_impl(prev, fd);
  return res.ok ? res : { ...res, values: echoValues(fd) };
}
