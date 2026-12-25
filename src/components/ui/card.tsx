import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function GlassCard({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("glass rounded-glass", className)} {...props} />;
}

export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: "neutral" | "success" | "warning" | "danger" | "solid" }) {
  const tones = {
    neutral: "border-ivory/15 text-ivory/70",
    success: "border-success/30 text-success bg-success/10",
    warning: "border-warning/30 text-warning bg-warning/10",
    danger: "border-rec/40 text-[#ff8a85] bg-rec/10",
    solid: "border-transparent bg-ivory text-midnight",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-wide",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-1 w-full overflow-hidden rounded-full bg-ivory/10", className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-ivory transition-[width] duration-700 ease-premium" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function EmptyState({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="glass flex flex-col items-center rounded-glass px-6 py-14 text-center">
      <p className="font-display text-lg font-light">{title}</p>
      {text && <p className="mt-2 max-w-md text-sm text-ivory/60">{text}</p>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
