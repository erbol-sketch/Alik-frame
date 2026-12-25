import type { ReactNode } from "react";

export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="animate-fade-up">
      <h1 className="font-display text-3xl font-light sm:text-4xl">{title}</h1>
      {subtitle && <p className="mt-3 text-ivory/55">{subtitle}</p>}
      <div className="glass mt-8 rounded-[1.75rem] p-6 sm:p-8">{children}</div>
      {footer && <div className="mt-6 text-center text-sm text-ivory/55">{footer}</div>}
    </div>
  );
}
