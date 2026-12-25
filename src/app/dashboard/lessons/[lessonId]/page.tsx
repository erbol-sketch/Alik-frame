import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Clock, Lock } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/guards";
import { formatDuration } from "@/lib/media";
import { decideLessonAccess, lessonAccessSelect, loadAccessContext } from "@/services/access";
import { accessLabel } from "@/components/dashboard/lesson-card";
import { VideoPlayer } from "@/components/player/video-player";
import { PasswordGate } from "@/components/player/password-gate";
import { Badge } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";

export const metadata: Metadata = { title: "Урок", robots: { index: false } };

export default async function LessonPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const { user } = await requireUser();

  const lesson = await db.lesson.findUnique({
    where: { id: lessonId },
    select: {
      ...lessonAccessSelect,
      title: true,
      description: true,
      durationSec: true,
      position: true,
      videoKey: true,
      course: { select: { isPublished: true, title: true, slug: true } },
    },
  });
  if (!lesson || (!lesson.course.isPublished && user.role !== "ADMIN")) notFound();

  const [ctx, siblings, progress] = await Promise.all([
    loadAccessContext(user),
    db.lesson.findMany({ where: { courseId: lesson.courseId }, orderBy: { position: "asc" }, select: { id: true, title: true, position: true } }),
    db.lessonProgress.findUnique({ where: { userId_lessonId: { userId: user.id, lessonId } }, select: { positionSec: true } }),
  ]);
  const access = decideLessonAccess(lesson, ctx);
  const idx = siblings.findIndex((s) => s.id === lesson.id);
  const prev = siblings[idx - 1];
  const next = siblings[idx + 1];

  return (
    <div>
      <Link href={`/dashboard/courses/${lesson.course.slug}`} className="inline-flex items-center gap-2 text-sm text-ivory/55 transition hover:text-ivory">
        <ArrowLeft className="size-4" strokeWidth={1.5} /> {lesson.course.title}
      </Link>

      <div className="mt-6">
        {access.status === "available" ? (
          lesson.videoKey ? (
            <VideoPlayer lessonId={lesson.id} watermark={`${user.email} · ID ${user.id.slice(-8)}`} startAt={progress?.positionSec ?? 0} />
          ) : (
            <Placeholder text="Видео для этого урока ещё не загружено." />
          )
        ) : access.status === "password" ? (
          <PasswordGate lessonId={lesson.id} />
        ) : (
          <Placeholder text={accessLabel(access).text}>
            <LinkButton href={`/dashboard/courses/${lesson.course.slug}`} variant="outline" size="sm" className="mt-6">
              К курсу
            </LinkButton>
          </Placeholder>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_18rem]">
        <div>
          <p className="font-display text-xs text-ivory/45">Урок {String(lesson.position).padStart(2, "0")}</p>
          <h1 className="mt-2 font-display text-2xl font-light sm:text-3xl">{lesson.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Badge tone={accessLabel(access).tone}>{accessLabel(access).text}</Badge>
            {lesson.durationSec > 0 && (
              <span className="flex items-center gap-1.5 text-xs text-ivory/50">
                <Clock className="size-3.5" strokeWidth={1.5} /> {formatDuration(lesson.durationSec)}
              </span>
            )}
          </div>
          {lesson.description && <p className="mt-6 whitespace-pre-line leading-relaxed text-ivory/70">{lesson.description}</p>}
          <p className="mt-8 text-xs leading-relaxed text-ivory/35">
            Видео персонально маркировано данными вашего аккаунта. Запись, копирование и распространение материалов курса запрещены.
          </p>
        </div>
        <nav className="flex flex-col gap-3" aria-label="Навигация по урокам">
          {prev && (
            <Link href={`/dashboard/lessons/${prev.id}`} className="glass flex items-center gap-3 rounded-2xl p-4 text-sm transition hover:border-ivory/25">
              <ArrowLeft className="size-4 shrink-0 text-ivory/50" strokeWidth={1.5} />
              <span className="min-w-0">
                <span className="block text-xs text-ivory/45">Предыдущий</span>
                <span className="block truncate">{prev.title}</span>
              </span>
            </Link>
          )}
          {next && (
            <Link href={`/dashboard/lessons/${next.id}`} className="glass flex items-center justify-between gap-3 rounded-2xl p-4 text-sm transition hover:border-ivory/25">
              <span className="min-w-0">
                <span className="block text-xs text-ivory/45">Следующий</span>
                <span className="block truncate">{next.title}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-ivory/50" strokeWidth={1.5} />
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
}

function Placeholder({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div className="glass grid aspect-video w-full place-items-center rounded-glass p-6 text-center">
      <div>
        <Lock className="mx-auto size-8 text-ivory/50" strokeWidth={1.2} />
        <p className="mt-4 text-ivory/70">{text}</p>
        {children}
      </div>
    </div>
  );
}
