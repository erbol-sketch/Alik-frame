"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { courseSchema, idSchema } from "@/lib/validation/admin";
import { formToObject, zodFieldErrors, type FormState, echoValues } from "@/lib/validation/form";
import { storage } from "@/lib/video/storage";
import { saveCover, slugify, withAdmin } from "./_shared";

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  let slug = base;
  for (let i = 2; ; i++) {
    const clash = await db.course.findFirst({ where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) }, select: { id: true } });
    if (!clash) return slug;
    slug = `${base}-${i}`;
  }
}

async function saveCourseAction_impl(_: FormState, fd: FormData): Promise<FormState> {
  let createdId: string | null = null;
  const result = await withAdmin(async (auth) => {
    const courseId = fd.get("courseId") ? idSchema.parse(fd.get("courseId")) : null;
    const parsed = courseSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error) };
    const d = parsed.data;

    let coverKey: string | null;
    try {
      coverKey = await saveCover(fd.get("cover"));
    } catch (e) {
      return { fieldErrors: { cover: (e as Error).message } };
    }

    const slug = await uniqueSlug(d.slug || slugify(d.title), courseId ?? undefined);
    const data = {
      title: d.title,
      subtitle: d.subtitle,
      slug,
      description: d.description,
      priceCents: Math.round(d.price * 100),
      currency: d.currency,
      isPublished: d.isPublished,
      ...(coverKey ? { coverKey } : {}),
    };

    try {
      if (courseId) {
        const prev = await db.course.findUnique({ where: { id: courseId }, select: { coverKey: true } });
        if (!prev) return { error: "Курс не найден" };
        await db.course.update({ where: { id: courseId }, data });
        if (coverKey && prev.coverKey) await storage().remove(prev.coverKey);
        await logActivity({ type: "COURSE_UPDATED", actorId: auth.user.id, courseId, message: `Курс «${d.title}» изменён` });
      } else {
        const created = await db.course.create({ data, select: { id: true } });
        createdId = created.id;
        await logActivity({ type: "COURSE_CREATED", actorId: auth.user.id, courseId: created.id, message: `Создан курс «${d.title}»` });
      }
    } catch (e) {
      if (coverKey) await storage().remove(coverKey);
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { fieldErrors: { slug: "Такой адрес уже занят" } };
      throw e;
    }
    revalidatePath("/admin/courses");
    revalidatePath("/");
    if (courseId) revalidatePath(`/admin/courses/${courseId}`);
    return { ok: true, message: "Курс сохранён" };
  });
  if (createdId) redirect(`/admin/courses/${createdId}`);
  return result;
}

export async function deleteCourseAction(_: FormState, fd: FormData): Promise<FormState> {
  const result = await withAdmin(async (auth) => {
    const courseId = idSchema.parse(fd.get("courseId"));
    const course = await db.course.findUnique({
      where: { id: courseId },
      select: { title: true, coverKey: true, lessons: { select: { videoKey: true, coverKey: true } } },
    });
    if (!course) return { error: "Курс не найден" };
    await db.course.delete({ where: { id: courseId } });
    // Remove private files only after the DB rows are gone.
    const keys = [course.coverKey, ...course.lessons.flatMap((l) => [l.videoKey, l.coverKey])].filter(Boolean) as string[];
    await Promise.all(keys.map((k) => storage().remove(k)));
    await logActivity({ type: "COURSE_DELETED", level: "WARNING", actorId: auth.user.id, message: `Курс «${course.title}» удалён вместе с ${course.lessons.length} уроками` });
    revalidatePath("/admin/courses");
    revalidatePath("/");
    return { ok: true };
  });
  if (result.ok) redirect("/admin/courses");
  return result;
}

export async function saveCourseAction(prev: FormState, fd: FormData): Promise<FormState> {
  const res = await saveCourseAction_impl(prev, fd);
  return res.ok ? res : { ...res, values: echoValues(fd) };
}
