import Link from "next/link";
import type { ActivityType, LogLevel } from "@prisma/client";
import { ACTIVITY_LABELS } from "@/lib/activity-labels";
import { formatDate } from "@/lib/media";
import { cn } from "@/lib/cn";

export type LogRow = {
  id: string;
  type: ActivityType;
  level: LogLevel;
  email: string | null;
  message: string | null;
  ip: string | null;
  createdAt: Date;
  actorId: string | null;
  targetUserId: string | null;
  actor?: { email: string } | null;
};

const LEVEL_DOT: Record<LogLevel, string> = { INFO: "bg-ivory/40", WARNING: "bg-warning", CRITICAL: "bg-rec" };

export function LogList({ rows, compact }: { rows: LogRow[]; compact?: boolean }) {
  if (rows.length === 0) return <p className="py-6 text-sm text-ivory/45">Записей нет.</p>;
  return (
    <ul className="divide-y divide-ivory/[0.07]">
      {rows.map((r) => {
        const userId = r.targetUserId ?? r.actorId;
        const who = r.email ?? r.actor?.email ?? "—";
        return (
          <li key={r.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-4">
            <span className="flex items-center gap-3 sm:w-56 sm:shrink-0">
              <span className={cn("size-2 shrink-0 rounded-full", LEVEL_DOT[r.level])} title={r.level} />
              <span className="text-sm">{ACTIVITY_LABELS[r.type]}</span>
            </span>
            <span className="min-w-0 flex-1 text-sm text-ivory/60">
              {userId ? (
                <Link href={`/admin/users/${userId}`} className="text-ivory/85 hover:underline">
                  {who}
                </Link>
              ) : (
                who
              )}
              {r.message && <span className="block truncate text-xs text-ivory/45 sm:inline sm:before:content-['_·_']">{r.message}</span>}
            </span>
            {!compact && <span className="font-mono text-[11px] text-ivory/35 sm:w-32">{r.ip ?? ""}</span>}
            <span className="text-xs text-ivory/40 sm:w-36 sm:text-right">{formatDate(r.createdAt, true)}</span>
          </li>
        );
      })}
    </ul>
  );
}
