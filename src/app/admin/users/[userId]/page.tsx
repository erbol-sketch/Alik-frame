import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/guards";
import { formatDate } from "@/lib/media";
import { describeUserAgent } from "@/lib/user-agent";
import {
  blockUserAction,
  deleteUserAction,
  revokeSessionsAction,
  setEnrollmentAction,
  setLessonRuleAction,
  setUserMaxSessionsAction,
  unblockUserAction,
  verifyEmailManuallyAction,
} from "@/actions/admin/users";
import { PageHeader } from "@/components/dashboard/app-shell";
import { LogList } from "@/components/admin/log-list";
import { ActionForm } from "@/components/ui/action-form";
import { Badge, GlassCard } from "@/components/ui/card";
import { getSettings } from "@/services/settings";

export const metadata = { title: "Профиль пользователя" };

const ENROLL = { ACTIVE: ["Доступ открыт", "success"], PENDING: ["Ждёт подтверждения", "warning"], REVOKED: ["Отозван", "danger"] } as const;

export default async function AdminUserPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const { user: me } = await requireAdmin();

  const [user, courses, settings] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      include: {
        enrollments: true,
        lessonRules: true,
        sessions: { where: { revokedAt: null, expiresAt: { gt: new Date() } }, orderBy: { lastSeenAt: "desc" } },
        _count: { select: { progress: { where: { completed: true } } } },
      },
    }),
    db.course.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, title: true, lessons: { orderBy: { position: "asc" }, select: { id: true, title: true, position: true } } } }),
    getSettings(),
  ]);
  if (!user) notFound();

  const logs = await db.activityLog.findMany({
    where: { OR: [{ actorId: userId }, { targetUserId: userId }] },
    orderBy: { createdAt: "desc" },
    take: 30,
    include: { actor: { select: { email: true } } },
  });

  const enrollmentBy = new Map(user.enrollments.map((e) => [e.courseId, e]));
  const ruleBy = new Map(user.lessonRules.map((r) => [r.lessonId, r.mode]));
  const isSelf = user.id === me.id;
  const editable = !isSelf && user.role !== "ADMIN";
  const fields = { userId: user.id };

  return (
    <>
      <PageHeader
        title={`${user.firstName} ${user.lastName}`}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            {user.email}
            {user.status === "BLOCKED" ? <Badge tone="danger">Заблокирован</Badge> : <Badge tone="success">Активен</Badge>}
            {user.role === "ADMIN" && <Badge tone="solid">Admin</Badge>}
          </span>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <GlassCard className="p-6">
          <h2 className="mb-4 font-display text-lg font-light">Аккаунт</h2>
          <dl className="space-y-3 text-sm">
            {[
              ["Имя", user.firstName],
              ["Фамилия", user.lastName],
              ["Email", user.email],
              ["Регистрация", formatDate(user.createdAt, true)],
              ["Последняя активность", user.lastActiveAt ? formatDate(user.lastActiveAt, true) : "—"],
              ["Email подтверждён", user.emailVerifiedAt ? formatDate(user.emailVerifiedAt) : "нет"],
              ["Просмотрено уроков", String(user._count.progress)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-ivory/45">{k}</dt>
                <dd className="truncate text-right">{v}</dd>
              </div>
            ))}
          </dl>
          {user.status === "BLOCKED" && (
            <p className="mt-4 rounded-xl border border-rec/30 bg-rec/10 p-3 text-xs text-[#ffb4b0]">
              Заблокирован {user.blockedAt ? formatDate(user.blockedAt, true) : ""}
              {user.blockedReason ? ` · Причина: ${user.blockedReason}` : ""}
            </p>
          )}
          {!user.emailVerifiedAt && (
            <ActionForm className="mt-4" action={verifyEmailManuallyAction} fields={fields} label="Подтвердить email вручную" />
          )}
        </GlassCard>

        <GlassCard className="p-6 lg:col-span-2">
          <h2 className="mb-4 font-display text-lg font-light">Доступ к курсам</h2>
          {courses.length === 0 && <p className="text-sm text-ivory/45">Курсов пока нет.</p>}
          <ul className="divide-y divide-ivory/[0.07]">
            {courses.map((c) => {
              const e = enrollmentBy.get(c.id);
              return (
                <li key={c.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm">{c.title}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ivory/45">
                      {e ? <Badge tone={ENROLL[e.status][1]}>{ENROLL[e.status][0]}</Badge> : <Badge>Нет доступа</Badge>}
                      {e?.note && <span>«{e.note}»</span>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {e?.status !== "ACTIVE" && (
                      <ActionForm action={setEnrollmentAction} fields={{ ...fields, courseId: c.id, op: "grant" }} label={e?.status === "PENDING" ? "Подтвердить покупку" : "Выдать доступ"} variant="primary" />
                    )}
                    {e && e.status !== "REVOKED" && (
                      <ActionForm action={setEnrollmentAction} fields={{ ...fields, courseId: c.id, op: "revoke" }} label="Отозвать" confirm="Отозвать доступ?" />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </GlassCard>
      </div>

      {courses.some((c) => c.lessons.length > 0) && (
        <GlassCard className="mt-5 p-6">
          <h2 className="font-display text-lg font-light">Индивидуальный доступ к урокам</h2>
          <p className="mb-4 mt-1 text-xs text-ivory/45">
            «Открыть» — доступ к уроку без покупки курса. «Закрыть» — запрет даже при купленном курсе. Пароль урока по-прежнему требуется.
          </p>
          <div className="space-y-6">
            {courses.map((c) =>
              c.lessons.length === 0 ? null : (
                <div key={c.id}>
                  <p className="mb-2 text-xs uppercase tracking-[0.15em] text-ivory/40">{c.title}</p>
                  <ul className="divide-y divide-ivory/[0.07]">
                    {c.lessons.map((l) => {
                      const rule = ruleBy.get(l.id);
                      return (
                        <li key={l.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                          <span className="text-sm">
                            <span className="mr-2 font-display text-xs text-ivory/40">{String(l.position).padStart(2, "0")}</span>
                            {l.title}
                            {rule && <Badge tone={rule === "ALLOW" ? "success" : "danger"} className="ml-2">{rule === "ALLOW" ? "открыт" : "закрыт"}</Badge>}
                          </span>
                          <ActionForm action={setLessonRuleAction} fields={{ ...fields, lessonId: l.id }} label="Применить" className="sm:flex-row sm:items-center">
                            <select name="mode" defaultValue={rule ?? "NONE"} className="h-9 rounded-full border border-ivory/15 bg-midnight px-3 text-xs">
                              <option value="NONE">По умолчанию</option>
                              <option value="ALLOW">Открыть</option>
                              <option value="DENY">Закрыть</option>
                            </select>
                          </ActionForm>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ),
            )}
          </div>
        </GlassCard>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <GlassCard className="p-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-light">Сессии ({user.sessions.length})</h2>
            {user.sessions.length > 0 && <ActionForm action={revokeSessionsAction} fields={fields} label="Завершить все" />}
          </div>
          <ul className="divide-y divide-ivory/[0.07]">
            {user.sessions.map((s) => (
              <li key={s.id} className="py-3 text-sm">
                {describeUserAgent(s.userAgent)}
                <span className="block text-xs text-ivory/45">
                  {s.ip ?? "—"} · {formatDate(s.lastSeenAt, true)}
                </span>
              </li>
            ))}
            {user.sessions.length === 0 && <li className="py-3 text-sm text-ivory/45">Активных сессий нет</li>}
          </ul>
          <ActionForm className="mt-5" action={setUserMaxSessionsAction} fields={fields} label="Сохранить лимит">
            <label className="text-xs text-ivory/50" htmlFor="maxSessions">
              Лимит одновременных сессий (пусто — общий: {settings.maxSessionsPerUser})
            </label>
            <input id="maxSessions" name="maxSessions" type="number" min={1} max={20} defaultValue={user.maxSessions ?? ""} className="h-10 w-32 rounded-full border border-ivory/15 bg-transparent px-4 text-sm" />
          </ActionForm>
        </GlassCard>

        <GlassCard className="p-6">
          <h2 className="mb-4 font-display text-lg font-light">Управление аккаунтом</h2>
          {!editable ? (
            <p className="text-sm text-ivory/45">Блокировка и удаление недоступны для {isSelf ? "своего аккаунта" : "администраторов"}.</p>
          ) : (
            <div className="space-y-6">
              {user.status === "ACTIVE" ? (
                <ActionForm action={blockUserAction} fields={fields} label="Заблокировать" variant="danger">
                  <input name="reason" maxLength={300} placeholder="Причина блокировки (увидит пользователь)" className="h-11 rounded-2xl border border-ivory/15 bg-transparent px-4 text-sm placeholder:text-ivory/30" />
                </ActionForm>
              ) : (
                <ActionForm action={unblockUserAction} fields={fields} label="Разблокировать" variant="primary" />
              )}
              <div className="border-t border-ivory/10 pt-6">
                <p className="mb-3 text-xs text-ivory/45">Удаление необратимо: прогресс, доступы и сессии будут стёрты. Записи журнала сохранятся.</p>
                <ActionForm action={deleteUserAction} fields={fields} label="Удалить аккаунт" variant="danger" confirm="Да, удалить навсегда" />
              </div>
            </div>
          )}
        </GlassCard>
      </div>

      <GlassCard className="mt-5 p-6">
        <h2 className="mb-2 font-display text-lg font-light">Журнал пользователя</h2>
        <LogList rows={logs} />
      </GlassCard>
    </>
  );
}
