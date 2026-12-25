import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/guards";
import { formatDuration, formatPrice } from "@/lib/media";
import { getCoursesForUser } from "@/services/student";
import { PageHeader } from "@/components/dashboard/app-shell";
import { LessonCard } from "@/components/dashboard/lesson-card";
import { PurchaseRequest } from "@/components/dashboard/purchase-request";
import { Badge, GlassCard, ProgressBar } from "@/components/ui/card";

export const metadata: Metadata = { title: "Курс" };

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user } = await requireUser();
  const [course] = await getCoursesForUser(user, { slug });
  if (!course) notFound();

  const total = course.lessons.reduce((s, l) => s + l.durationSec, 0);

  return (
    <>
      <PageHeader
        title={course.title}
        subtitle={
          <span>
            {course.subtitle ? `${course.subtitle} · ` : ""}
            {course.stats.total} уроков{total ? ` · ${formatDuration(total)}` : ""}
          </span>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <GlassCard className="p-6 sm:p-8">
          <p className="whitespace-pre-line leading-relaxed text-ivory/70">{course.description || "Описание курса скоро появится."}</p>
        </GlassCard>

        <GlassCard className="p-6">
          {course.enrollment === "ACTIVE" ? (
            <>
              <Badge tone="success">Доступ открыт</Badge>
              <p className="mt-5 font-display text-4xl font-light">{course.stats.percent}%</p>
              <p className="mt-1 text-sm text-ivory/50">
                пройдено {course.stats.completed} из {course.stats.total}
              </p>
              <ProgressBar value={course.stats.percent} className="mt-5" />
            </>
          ) : course.enrollment === "PENDING" ? (
            <>
              <Badge tone="warning">Ожидает подтверждения</Badge>
              <p className="mt-4 text-sm text-ivory/60">Заявка отправлена. Доступ откроется, когда автор подтвердит оплату.</p>
            </>
          ) : course.enrollment === "REVOKED" ? (
            <>
              <Badge tone="danger">Доступ отозван</Badge>
              <p className="mt-4 text-sm text-ivory/60">Свяжитесь с автором курса, чтобы восстановить доступ.</p>
            </>
          ) : (
            <>
              <p className="text-[11px] uppercase tracking-[0.25em] text-ivory/45">Стоимость</p>
              <p className="mt-3 font-display text-3xl font-light">{course.priceCents > 0 ? formatPrice(course.priceCents, course.currency) : "Бесплатно"}</p>
              <p className="mb-5 mt-3 text-sm text-ivory/55">
                Оплатите курс у автора, затем отправьте заявку — после проверки оплаты доступ откроется автоматически.
              </p>
              <PurchaseRequest courseId={course.id} />
            </>
          )}
        </GlassCard>
      </div>

      <h2 className="mb-5 mt-14 font-display text-xl font-light">Уроки</h2>
      {course.lessons.length === 0 ? (
        <p className="text-sm text-ivory/50">Уроки скоро появятся.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {course.lessons.map((l) => (
            <LessonCard key={l.id} lesson={l} />
          ))}
        </div>
      )}
    </>
  );
}
