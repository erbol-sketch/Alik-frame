import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, CalendarDays, Mail, PlayCircle } from "lucide-react";
import { requireUser } from "@/lib/auth/guards";
import { formatDate, formatDuration } from "@/lib/media";
import { getCoursesForUser, getRecentLessons } from "@/services/student";
import { getSettings } from "@/services/settings";
import { PageHeader } from "@/components/dashboard/app-shell";
import { LessonCard } from "@/components/dashboard/lesson-card";
import { VerifyBanner } from "@/components/dashboard/verify-banner";
import { Badge, EmptyState, GlassCard, ProgressBar } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";

export const metadata: Metadata = { title: "Личный кабинет" };

const ENROLLMENT_LABEL = { ACTIVE: "Доступ открыт", PENDING: "Ожидает подтверждения", REVOKED: "Доступ отозван" } as const;

function greeting() {
  const h = Number(new Intl.DateTimeFormat("ru-RU", { hour: "numeric", timeZone: "Asia/Almaty" }).format(new Date()));
  return h < 5 ? "Доброй ночи" : h < 12 ? "Доброе утро" : h < 18 ? "Добрый день" : "Добрый вечер";
}

export default async function DashboardPage() {
  const { user } = await requireUser();
  const [courses, recent, settings] = await Promise.all([getCoursesForUser(user), getRecentLessons(user), getSettings()]);

  const myCourses = courses.filter((c) => c.enrollment);
  const lessons = courses.flatMap((c) => c.lessons);
  const available = lessons.filter((l) => l.access.status === "available" || l.access.status === "password");
  const locked = lessons.filter((l) => l.access.status === "locked" || l.access.status === "closed");
  const completed = lessons.filter((l) => l.progress?.completed).length;
  const percent = available.length ? Math.round((completed / available.length) * 100) : 0;

  return (
    <>
      <PageHeader title={`${greeting()}, ${user.firstName}`} subtitle="Продолжайте с того места, где остановились" />

      {!user.emailVerifiedAt && settings.requireEmailVerified && <VerifyBanner email={user.email} />}

      <div className="grid gap-5 lg:grid-cols-3">
        <GlassCard className="p-6 lg:col-span-2">
          <p className="text-[11px] uppercase tracking-[0.25em] text-ivory/45">Прогресс обучения</p>
          <div className="mt-5 flex items-end gap-4">
            <span className="font-display text-6xl font-light">{percent}%</span>
            <span className="pb-2 text-sm text-ivory/55">
              {completed} из {available.length} доступных уроков
            </span>
          </div>
          <ProgressBar value={percent} className="mt-6" />
          <dl className="mt-6 grid grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-ivory/45">Доступно</dt>
              <dd className="mt-1 font-display text-xl font-light">{available.length}</dd>
            </div>
            <div>
              <dt className="text-ivory/45">Закрыто</dt>
              <dd className="mt-1 font-display text-xl font-light">{locked.length}</dd>
            </div>
            <div>
              <dt className="text-ivory/45">Курсов</dt>
              <dd className="mt-1 font-display text-xl font-light">{myCourses.length}</dd>
            </div>
          </dl>
        </GlassCard>

        <GlassCard className="p-6">
          <p className="text-[11px] uppercase tracking-[0.25em] text-ivory/45">Аккаунт</p>
          <p className="mt-5 font-display text-xl font-light">
            {user.firstName} {user.lastName}
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-ivory/60">
            <li className="flex items-center gap-3">
              <Mail className="size-4" strokeWidth={1.5} /> <span className="truncate">{user.email}</span>
            </li>
            <li className="flex items-center gap-3">
              <CalendarDays className="size-4" strokeWidth={1.5} /> С нами с {formatDate(user.createdAt)}
            </li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            <Badge tone={user.emailVerifiedAt ? "success" : "warning"}>{user.emailVerifiedAt ? "Email подтверждён" : "Email не подтверждён"}</Badge>
          </div>
          <LinkButton href="/dashboard/settings" variant="outline" size="sm" className="mt-6">
            Настройки профиля
          </LinkButton>
        </GlassCard>
      </div>

      {/* My courses */}
      <section className="mt-14">
        <h2 className="mb-5 font-display text-xl font-light">Мои курсы</h2>
        {myCourses.length === 0 ? (
          <EmptyState title="У вас пока нет курсов" text="Выберите курс, оплатите его и отправьте заявку — автор подтвердит доступ.">
            <LinkButton href="/dashboard/courses">Выбрать курс</LinkButton>
          </EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {myCourses.map((c) => (
              <Link key={c.id} href={`/dashboard/courses/${c.slug}`} className="group glass block rounded-glass p-6 transition duration-500 hover:border-ivory/25">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-light">{c.title}</h3>
                    {c.subtitle && <p className="mt-1 text-sm text-ivory/50">{c.subtitle}</p>}
                  </div>
                  <ArrowUpRight className="size-5 text-ivory/40 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ivory" strokeWidth={1.5} />
                </div>
                <div className="mt-6 flex items-center justify-between text-xs text-ivory/50">
                  <Badge tone={c.enrollment === "ACTIVE" ? "success" : c.enrollment === "PENDING" ? "warning" : "danger"}>
                    {ENROLLMENT_LABEL[c.enrollment!]}
                  </Badge>
                  <span>
                    {c.stats.completed}/{c.stats.total} уроков
                  </span>
                </div>
                <ProgressBar value={c.stats.percent} className="mt-4" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recently watched */}
      {recent.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 font-display text-xl font-light">Недавно просмотренные</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {recent.map((r) => (
              <li key={r.id}>
                <Link href={`/dashboard/lessons/${r.id}`} className="glass flex items-center gap-4 rounded-2xl p-4 transition hover:border-ivory/25">
                  <PlayCircle className="size-9 shrink-0 text-ivory/70" strokeWidth={1} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{r.title}</span>
                    <span className="block text-xs text-ivory/45">
                      {r.courseTitle} · {r.completed ? "просмотрен" : `остановились на ${formatDuration(r.positionSec)}`}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Available & locked lessons */}
      <section className="mt-14">
        <h2 className="mb-5 font-display text-xl font-light">Доступные уроки</h2>
        {available.length === 0 ? (
          <p className="text-sm text-ivory/50">Пока нет доступных уроков.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {available.map((l) => (
              <LessonCard key={l.id} lesson={l} />
            ))}
          </div>
        )}
      </section>

      {locked.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 font-display text-xl font-light">Заблокированные уроки</h2>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {locked.map((l) => (
              <LessonCard key={l.id} lesson={l} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
