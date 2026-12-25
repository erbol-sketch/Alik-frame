import type { ReactNode } from "react";
import Link from "next/link";

export function StatCard({ label, value, icon, href }: { label: string; value: number | string; icon: ReactNode; href?: string }) {
  const inner = (
    <div className="glass group h-full rounded-glass p-5 transition duration-500 hover:border-ivory/25">
      <div className="flex items-start justify-between gap-2 text-ivory/50">
        <span className="text-[11px] uppercase leading-snug tracking-[0.14em]">{label}</span>
        <span className="transition group-hover:text-ivory">{icon}</span>
      </div>
      <p className="mt-4 font-display text-3xl font-light">{value}</p>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}
