import { Logo } from "@/components/ui/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grain relative grid min-h-dvh overflow-hidden lg:grid-cols-[1fr_1.1fr]">
      <div aria-hidden className="pointer-events-none absolute -left-32 top-1/4 size-[34rem] rounded-full bg-[#1d3550] opacity-70 blur-[140px]" />
      <aside className="relative hidden flex-col justify-between p-12 lg:flex">
        <Logo />
        <div>
          <p className="font-display text-5xl font-light leading-[1.05]">
            Каждый кадр —<br />
            <span className="text-ivory/45">осознанный выбор.</span>
          </p>
          <p className="mt-6 max-w-sm text-ivory/55">Академия мобильной видеосъёмки, монтажа и создания контента.</p>
        </div>
        <p className="text-xs text-ivory/35">© Alik Frame Academy</p>
      </aside>
      <main className="relative flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden">
            <Logo />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
