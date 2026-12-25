import { Lock } from "lucide-react";
import { db } from "@/lib/db";
import { formatDuration, formatPrice } from "@/lib/media";
import { LinkButton } from "@/components/ui/button";
import { Eyebrow, Section, SectionTitle } from "./section";

/** Programme is built from the real published course(s) in the database. */
export async function Program() {
  const courses = await db.course
    .findMany({
      where: { isPublished: true },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        title: true,
        subtitle: true,
        priceCents: true,
        currency: true,
        lessons: { orderBy: { position: "asc" }, select: { id: true, title: true, durationSec: true, isFree: true, position: true } },
      },
    })
    .catch(() => []);

  return (
    <Section id="program">
      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <div>
          <Eyebrow>Программа обучения</Eyebrow>
          <SectionTitle>Шаг за шагом —<br className="hidden sm:block" /> от кадра до монтажа</SectionTitle>
        </div>
        <LinkButton href="/register" variant="outline">
          Получить доступ
        </LinkButton>
      </div>

      {courses.length === 0 ? (
        <p className="glass mt-14 rounded-glass p-10 text-center text-ivory/60">Программа курса скоро появится.</p>
      ) : (
        <div className="mt-14 space-y-12">
          {courses.map((course) => {
            const total = course.lessons.reduce((s, l) => s + l.durationSec, 0);
            return (
              <div key={course.id}>
                <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-ivory/10 pb-5">
                  <div>
                    <h3 className="font-display text-xl font-light">{course.title}</h3>
                    {course.subtitle && <p className="mt-1 text-sm text-ivory/55">{course.subtitle}</p>}
                  </div>
                  <p className="text-sm text-ivory/55">
                    {course.lessons.length} уроков · {formatDuration(total)}
                    {course.priceCents > 0 && <span className="ml-3 text-ivory">{formatPrice(course.priceCents, course.currency)}</span>}
                  </p>
                </div>
                <ol className="grid gap-3 md:grid-cols-2">
                  {course.lessons.map((l) => (
                    <li key={l.id} className="group glass flex items-center gap-5 rounded-2xl px-5 py-4 transition duration-500 ease-premium hover:border-ivory/25 hover:bg-ivory/[0.06]">
                      <span className="font-display text-sm text-ivory/35 transition group-hover:text-ivory">{String(l.position).padStart(2, "0")}</span>
                      <span className="flex-1 text-[15px]">{l.title}</span>
                      <span className="text-xs text-ivory/45">{l.durationSec ? formatDuration(l.durationSec) : ""}</span>
                      {l.isFree ? (
                        <span className="rounded-full border border-ivory/20 px-2 py-0.5 text-[10px] uppercase tracking-wider text-ivory/70">free</span>
                      ) : (
                        <Lock className="size-3.5 text-ivory/30" strokeWidth={1.5} aria-label="Платный урок" />
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </div>
      )}
    </Section>
  );
}
