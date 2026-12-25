import Link from "next/link";
import { CheckCircle2, Clock, KeyRound, Lock, Play, ShieldOff } from "lucide-react";
import { Badge, ProgressBar } from "@/components/ui/card";
import { coverUrl, formatDuration } from "@/lib/media";
import { cn } from "@/lib/cn";
import type { LessonCardData } from "@/services/student";
import type { LessonAccessState } from "@/types/access";

const LOCK_TEXT = {
  not_enrolled: "Доступен после покупки курса",
  pending: "Ожидает подтверждения оплаты",
  revoked: "Доступ отозван",
  denied: "Урок закрыт для вас",
  unverified: "Подтвердите email",
} as const;

export function accessLabel(a: LessonAccessState): { text: string; tone: "success" | "warning" | "neutral" | "danger" } {
  switch (a.status) {
    case "available":
      return { text: "Доступен", tone: "success" };
    case "password":
      return { text: "Нужен пароль", tone: "warning" };
    case "closed":
      return { text: "Закрыт автором", tone: "neutral" };
    case "locked":
      return { text: LOCK_TEXT[a.reason], tone: a.reason === "denied" || a.reason === "revoked" ? "danger" : "neutral" };
  }
}

export function LessonCard({ lesson }: { lesson: LessonCardData }) {
  const { access } = lesson;
  const open = access.status === "available" || access.status === "password";
  const label = accessLabel(access);
  const cover = coverUrl(lesson.coverKey);
  const pct = lesson.progress && lesson.durationSec ? (lesson.progress.positionSec / lesson.durationSec) * 100 : 0;

  const Icon = access.status === "available" ? Play : access.status === "password" ? KeyRound : access.status === "closed" ? ShieldOff : Lock;

  const body = (
    <article
      className={cn(
        "group glass flex h-full flex-col overflow-hidden rounded-glass transition-all duration-500 ease-premium",
        open ? "hover:-translate-y-1 hover:border-ivory/25" : "opacity-70",
      )}
    >
      <div className="relative aspect-video overflow-hidden bg-midnight-700">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className={cn("size-full object-cover transition duration-700 group-hover:scale-105", !open && "blur-[2px] grayscale")} />
        ) : (
          <div aria-hidden className="size-full bg-[radial-gradient(circle_at_30%_20%,#1d3550,#0d1b2a_70%)]" />
        )}
        <span className="absolute left-4 top-4 font-display text-xs text-ivory/80">Урок {String(lesson.position).padStart(2, "0")}</span>
        <span
          className={cn(
            "absolute right-4 top-4 grid size-10 place-items-center rounded-full backdrop-blur-md transition duration-500",
            open ? "bg-ivory text-midnight group-hover:scale-110" : "bg-midnight/60 text-ivory/70",
          )}
        >
          <Icon className="size-4" strokeWidth={1.6} />
        </span>
        {lesson.progress?.completed && (
          <span className="absolute bottom-3 left-4 flex items-center gap-1.5 text-xs text-success">
            <CheckCircle2 className="size-3.5" /> Просмотрен
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-[15px] font-semibold leading-snug">{lesson.title}</h3>
        {lesson.description && <p className="mt-2 line-clamp-2 text-sm text-ivory/55">{lesson.description}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <Badge tone={label.tone}>{label.text}</Badge>
          {lesson.durationSec > 0 && (
            <span className="flex items-center gap-1.5 text-xs text-ivory/45">
              <Clock className="size-3.5" strokeWidth={1.5} /> {formatDuration(lesson.durationSec)}
            </span>
          )}
        </div>
        {pct > 0 && !lesson.progress?.completed && <ProgressBar value={pct} className="mt-4" />}
      </div>
    </article>
  );

  return open ? (
    <Link href={`/dashboard/lessons/${lesson.id}`} className="block h-full rounded-glass">
      {body}
    </Link>
  ) : (
    body
  );
}
