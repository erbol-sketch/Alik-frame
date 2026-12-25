import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate, formatPrice } from "@/lib/media";
import { setEnrollmentAction } from "@/actions/admin/users";
import { PageHeader } from "@/components/dashboard/app-shell";
import { ActionForm } from "@/components/ui/action-form";
import { EmptyState } from "@/components/ui/card";

export const metadata = { title: "Заявки" };

export default async function RequestsPage() {
  const pending = await db.enrollment.findMany({
    where: { status: "PENDING" },
    orderBy: { requestedAt: "asc" },
    include: {
      user: { select: { id: true, firstName: true, lastName: true, email: true, emailVerifiedAt: true } },
      course: { select: { id: true, title: true, priceCents: true, currency: true } },
    },
  });

  return (
    <>
      <PageHeader title="Заявки на покупку" subtitle="Проверьте поступление оплаты и подтвердите доступ" />
      {pending.length === 0 ? (
        <EmptyState title="Новых заявок нет" text="Когда ученик отправит заявку после оплаты, она появится здесь." />
      ) : (
        <ul className="space-y-3">
          {pending.map((e) => (
            <li key={e.id} className="glass flex flex-col gap-5 rounded-glass p-5 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/users/${e.user.id}`} className="text-[15px] hover:underline">
                  {e.user.firstName} {e.user.lastName}
                </Link>
                <p className="text-xs text-ivory/50">
                  {e.user.email} {!e.user.emailVerifiedAt && "· email не подтверждён"}
                </p>
                <p className="mt-2 text-sm text-ivory/70">
                  {e.course.title} · {formatPrice(e.course.priceCents, e.course.currency)} · {formatDate(e.requestedAt, true)}
                </p>
                {e.note && <p className="mt-2 rounded-xl bg-ivory/5 px-3 py-2 text-sm text-ivory/70">«{e.note}»</p>}
              </div>
              <div className="flex flex-wrap items-start gap-2">
                <ActionForm action={setEnrollmentAction} fields={{ userId: e.user.id, courseId: e.course.id, op: "grant" }} label="Подтвердить оплату" variant="primary" />
                <ActionForm action={setEnrollmentAction} fields={{ userId: e.user.id, courseId: e.course.id, op: "revoke" }} label="Отклонить" confirm="Отклонить заявку?" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
