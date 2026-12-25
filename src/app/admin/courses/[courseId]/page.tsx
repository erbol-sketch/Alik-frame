import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowLeft, KeyRound, Film } from "lucide-react";
import { db } from "@/lib/db";
import { formatDuration } from "@/lib/media";
import { deleteCourseAction } from "@/actions/admin/courses";
import { moveLessonAction, toggleLessonOpenAction } from "@/actions/admin/lessons";
import { enrollByEmailAction, setEnrollmentAction } from "@/actions/admin/users";
import { PageHeader } from "@/components/dashboard/app-shell";
import { CourseForm } from "@/components/admin/course-form";
import { LessonForm } from "@/components/admin/lesson-form";
import { ActionForm } from "@/components/ui/action-form";
import { Badge, GlassCard } from "@/components/ui/card";

export const metadata = { title: "Курс" };

export default async function AdminCoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const course = await db.course.findUnique({
    where: { id: courseId },
    include: {
      lessons: { orderBy: { position: "asc" } },
      enrollments: { where: { status: { in: ["ACTIVE", "PENDING"] } }, include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } }, orderBy: { updatedAt: "desc" } },
    },
  });
  if (!course) notFound();

  return (
    <>
      <Link href="/admin/courses" className="mb-6 inline-flex items-center gap-2 text-sm text-ivory/55 hover:text-ivory">
        <ArrowLeft className="size-4" strokeWidth={1.5} /> Все курсы
      </Link>
      <PageHeader title={course.title} subtitle={course.isPublished ? "Опубликован" : "Черновик — не виден ученикам"} />

      <GlassCard className="p-6">
        <h2 className="mb-4 font-display text-lg font-light">Уроки ({course.lessons.length})</h2>
        {course.lessons.length === 0 && <p className="text-sm text-ivory/45">Добавьте первый урок ниже.</p>}
        <ul className="divide-y divide-ivory/[0.07]">
          {course.lessons.map((l, i) => (
            <li key={l.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-center">
              <div className="flex items-center gap-1">
                <ActionForm action={moveLessonAction} fields={{ lessonId: l.id, dir: "up" }} label={<ArrowUp className="size-3.5" aria-label="Выше" />} variant="ghost" />
                <ActionForm action={moveLessonAction} fields={{ lessonId: l.id, dir: "down" }} label={<ArrowDown className="size-3.5" aria-label="Ниже" />} variant="ghost" />
              </div>
              <Link href={`/admin/courses/${course.id}/lessons/${l.id}`} className="min-w-0 flex-1 hover:underline">
                <span className="mr-3 font-display text-xs text-ivory/40">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-sm">{l.title}</span>
              </Link>
              <div className="flex flex-wrap items-center gap-1.5">
                {l.durationSec > 0 && <span className="mr-2 text-xs text-ivory/45">{formatDuration(l.durationSec)}</span>}
                {l.videoKey ? <Badge tone="success"><Film className="size-3" /> видео</Badge> : <Badge tone="warning">нет видео</Badge>}
                {l.passwordHash && <Badge><KeyRound className="size-3" /> пароль</Badge>}
                {l.isFree && <Badge>пробный</Badge>}
                <ActionForm action={toggleLessonOpenAction} fields={{ lessonId: l.id }} label={l.isOpen ? "Открыт" : "Закрыт"} variant={l.isOpen ? "outline" : "danger"} />
              </div>
            </li>
          ))}
        </ul>
      </GlassCard>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <GlassCard className="p-6 sm:p-8">
          <h2 className="mb-6 font-display text-lg font-light">Новый урок</h2>
          <LessonForm courseId={course.id} />
        </GlassCard>
        <GlassCard className="p-6 sm:p-8">
          <h2 className="mb-6 font-display text-lg font-light">Параметры курса</h2>
          <CourseForm course={course} />
        </GlassCard>
      </div>

      <GlassCard className="mt-5 p-6">
        <h2 className="mb-4 font-display text-lg font-light">Ученики курса ({course.enrollments.length})</h2>
        <ActionForm action={enrollByEmailAction} fields={{ courseId: course.id }} label="Назначить на курс" variant="primary" className="mb-6 sm:flex-row sm:items-start">
          <input name="email" type="email" required placeholder="email ученика" className="h-9 flex-1 rounded-full border border-ivory/15 bg-transparent px-4 text-sm placeholder:text-ivory/30" />
        </ActionForm>
        <ul className="divide-y divide-ivory/[0.07]">
          {course.enrollments.map((e) => (
            <li key={e.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <Link href={`/admin/users/${e.user.id}`} className="text-sm hover:underline">
                {e.user.firstName} {e.user.lastName} <span className="text-ivory/45">· {e.user.email}</span>
              </Link>
              <div className="flex items-center gap-2">
                {e.status === "PENDING" ? (
                  <ActionForm action={setEnrollmentAction} fields={{ userId: e.user.id, courseId: course.id, op: "grant" }} label="Подтвердить" variant="primary" />
                ) : (
                  <Badge tone="success">Доступ открыт</Badge>
                )}
                <ActionForm action={setEnrollmentAction} fields={{ userId: e.user.id, courseId: course.id, op: "revoke" }} label="Отозвать" confirm="Отозвать доступ?" />
              </div>
            </li>
          ))}
          {course.enrollments.length === 0 && <li className="py-3 text-sm text-ivory/45">Учеников пока нет</li>}
        </ul>
      </GlassCard>

      <GlassCard className="mt-5 border-rec/20 p-6">
        <h2 className="font-display text-lg font-light">Удаление курса</h2>
        <p className="mb-4 mt-1 text-xs text-ivory/45">Будут удалены все уроки, видеофайлы, доступы и прогресс учеников по этому курсу.</p>
        <ActionForm action={deleteCourseAction} fields={{ courseId: course.id }} label="Удалить курс" variant="danger" confirm="Да, удалить курс" />
      </GlassCard>
    </>
  );
}
