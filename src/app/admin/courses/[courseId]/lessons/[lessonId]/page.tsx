import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { deleteLessonAction, removeLessonPasswordAction, setLessonPasswordAction, toggleLessonOpenAction } from "@/actions/admin/lessons";
import { PageHeader } from "@/components/dashboard/app-shell";
import { LessonForm } from "@/components/admin/lesson-form";
import { VideoUpload } from "@/components/admin/video-upload";
import { ActionForm } from "@/components/ui/action-form";
import { Badge, GlassCard } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";

export const metadata = { title: "Урок" };

export default async function AdminLessonPage({ params }: { params: Promise<{ courseId: string; lessonId: string }> }) {
  const { courseId, lessonId } = await params;
  const lesson = await db.lesson.findFirst({ where: { id: lessonId, courseId }, include: { course: { select: { title: true } }, _count: { select: { unlocks: true } } } });
  if (!lesson) notFound();
  const fields = { lessonId: lesson.id };

  return (
    <>
      <Link href={`/admin/courses/${courseId}`} className="mb-6 inline-flex items-center gap-2 text-sm text-ivory/55 hover:text-ivory">
        <ArrowLeft className="size-4" strokeWidth={1.5} /> {lesson.course.title}
      </Link>
      <PageHeader
        title={lesson.title}
        subtitle={`Урок ${lesson.position}`}
        actions={
          lesson.videoKey ? (
            <LinkButton href={`/dashboard/lessons/${lesson.id}`} variant="outline" size="sm">
              Предпросмотр
            </LinkButton>
          ) : undefined
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <GlassCard className="p-6 sm:p-8">
          <h2 className="mb-6 font-display text-lg font-light">Параметры урока</h2>
          <LessonForm courseId={courseId} lesson={lesson} />
        </GlassCard>

        <div className="space-y-5">
          <GlassCard className="p-6">
            <h2 className="mb-4 font-display text-lg font-light">Видео</h2>
            <VideoUpload lessonId={lesson.id} hasVideo={Boolean(lesson.videoKey)} />
            {lesson.videoSize != null && (
              <p className="mt-3 text-xs text-ivory/40">
                {lesson.videoMime} · {(Number(lesson.videoSize) / 1024 / 1024).toFixed(1)} МБ · хранится приватно, отдаётся только по подписанной ссылке
              </p>
            )}
          </GlassCard>

          <GlassCard className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-light">Пароль урока</h2>
              {lesson.passwordHash ? <Badge tone="success">установлен</Badge> : <Badge>нет</Badge>}
            </div>
            <p className="mb-4 text-xs text-ivory/45">
              Пароль хранится только в виде хеша — посмотреть его нельзя, только задать новый. После смены все ученики вводят пароль заново.
              {lesson.passwordHash ? ` Разблокировали: ${lesson._count.unlocks}.` : ""}
            </p>
            <ActionForm action={setLessonPasswordAction} fields={fields} label={lesson.passwordHash ? "Сменить пароль" : "Установить пароль"} variant="primary">
              <input name="password" type="text" autoComplete="off" required minLength={4} maxLength={64} placeholder="Новый пароль урока" className="h-11 rounded-2xl border border-ivory/15 bg-transparent px-4 text-sm placeholder:text-ivory/30" />
            </ActionForm>
            {lesson.passwordHash && (
              <ActionForm className="mt-3" action={removeLessonPasswordAction} fields={fields} label="Снять пароль" confirm="Снять пароль?" />
            )}
          </GlassCard>

          <GlassCard className="p-6">
            <h2 className="mb-4 font-display text-lg font-light">Доступность</h2>
            <ActionForm action={toggleLessonOpenAction} fields={fields} label={lesson.isOpen ? "Закрыть урок для всех" : "Открыть урок"} variant={lesson.isOpen ? "outline" : "primary"} />
            <div className="mt-6 border-t border-ivory/10 pt-6">
              <ActionForm action={deleteLessonAction} fields={fields} label="Удалить урок" variant="danger" confirm="Да, удалить урок и видео" />
            </div>
          </GlassCard>
        </div>
      </div>
    </>
  );
}
