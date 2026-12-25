import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { requireUser } from "@/lib/auth/guards";
import { coverUrl, formatPrice } from "@/lib/media";
import { getCoursesForUser } from "@/services/student";
import { PageHeader } from "@/components/dashboard/app-shell";
import { Badge, EmptyState, ProgressBar } from "@/components/ui/card";

export const metadata: Metadata = { title: "Курсы" };

export default async function CoursesPage() {
  const { user } = await requireUser();
  const courses = await getCoursesForUser(user);

  return (
    <>
      <PageHeader title="Курсы" subtitle="Все программы академии" />
      {courses.length === 0 ? (
        <EmptyState title="Курсы скоро появятся" />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {courses.map((c) => {
            const cover = coverUrl(c.coverKey);
            return (
              <Link key={c.id} href={`/dashboard/courses/${c.slug}`} className="group glass block overflow-hidden rounded-glass transition duration-500 hover:-translate-y-1 hover:border-ivory/25">
                <div className="relative aspect-[16/8] bg-midnight-700">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" className="size-full object-cover transition duration-700 group-hover:scale-105" />
                  ) : (
                    <div aria-hidden className="size-full bg-[radial-gradient(circle_at_70%_20%,#1d3550,#0d1b2a_70%)]" />
                  )}
                  <ArrowUpRight className="absolute right-5 top-5 size-5 text-ivory/70" strokeWidth={1.5} />
                </div>
                <div className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="font-display text-xl font-light">{c.title}</h2>
                    {c.priceCents > 0 && !c.enrollment && <span className="text-sm text-ivory/70">{formatPrice(c.priceCents, c.currency)}</span>}
                  </div>
                  {c.subtitle && <p className="mt-2 text-sm text-ivory/55">{c.subtitle}</p>}
                  <div className="mt-5 flex items-center justify-between text-xs text-ivory/50">
                    {c.enrollment === "ACTIVE" ? (
                      <Badge tone="success">Доступ открыт</Badge>
                    ) : c.enrollment === "PENDING" ? (
                      <Badge tone="warning">Ожидает подтверждения</Badge>
                    ) : c.enrollment === "REVOKED" ? (
                      <Badge tone="danger">Доступ отозван</Badge>
                    ) : (
                      <Badge>Не куплен</Badge>
                    )}
                    <span>{c.stats.total} уроков</span>
                  </div>
                  {c.enrollment === "ACTIVE" && <ProgressBar value={c.stats.percent} className="mt-4" />}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
