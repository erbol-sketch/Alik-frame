import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Section({
  id,
  tone = "dark",
  className,
  children,
}: {
  id?: string;
  tone?: "dark" | "light";
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "relative scroll-mt-24 px-5 py-24 sm:px-8 md:py-32",
        tone === "light" ? "bg-ivory text-midnight" : "bg-midnight text-ivory",
        className,
      )}
    >
      <div className="mx-auto max-w-7xl">{children}</div>
    </section>
  );
}

export function Eyebrow({ children, tone = "dark" }: { children: ReactNode; tone?: "dark" | "light" }) {
  return (
    <p className={cn("flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.32em]", tone === "light" ? "text-midnight/55" : "text-ivory/55")}>
      <span className="size-1.5 rounded-full bg-rec" aria-hidden />
      {children}
    </p>
  );
}

export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cn("mt-5 font-display text-3xl font-light leading-[1.1] text-balance sm:text-4xl md:text-5xl", className)}>{children}</h2>;
}
