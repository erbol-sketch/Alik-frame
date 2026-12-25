import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { coverUrl, formatPrice } from "@/lib/media";
import { PageHeader } from "@/components/dashboard/app-shell";
import { Badge, EmptyState } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";

export const metadata = { title: "Курсы" };

export default async function AdminCoursesPage() {
  const courses = await db.course.findMany({
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { lessons: true } }, enrollments: { where: { status: "ACTIVE" }, select: { id: true } } },
  });

  return (
    <>
      <PageHeader
        title="Курсы и уроки"
        actions={
          <LinkButton href="/admin/courses/new">
            <Plus className="size-4" strokeWidth={1.5} /> Новый курс
          </LinkButton>
        }
      />
      {courses.length === 0 ? (
        <EmptyState title="Курсов пока нет" text="Создайте первый курс, затем добавьте в него уроки и видео.">
          <LinkButton href="/admin/courses/new">Создать курс</LinkButton>
        </EmptyState>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => {
            const cover = coverUrl(c.coverKey);
            return (
              <Link key={c.id} href={`/admin/courses/${c.id}`} className="group glass overflow-hidden rounded-glass transition hover:-translate-y-1 hover:border-ivory/25">
                <div className="aspect-[16/8] bg-midnight-700">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" className="size-full object-cover" />
                  ) : (
                    <div className="size-full bg-[radial-gradient(circle_at_70%_20%,#1d3550,#0d1b2a_70%)]" />
                  )}
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-lg font-light">{c.title}</h2>
                    {c.isPublished ? <Badge tone="success">Опубликован</Badge> : <Badge>Черновик</Badge>}
                  </div>
                  <p className="mt-3 text-xs text-ivory/50">
                    {c._count.lessons} уроков · {c.enrollments.length} учеников · {formatPrice(c.priceCents, c.currency)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
