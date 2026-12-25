import { Plus } from "lucide-react";
import { landing } from "@/content/landing";
import { LinkButton } from "@/components/ui/button";
import { Eyebrow, Section, SectionTitle } from "./section";

export function Faq() {
  return (
    <Section id="faq">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        <div>
          <Eyebrow>FAQ</Eyebrow>
          <SectionTitle>Частые вопросы</SectionTitle>
          <div className="glass mt-10 rounded-glass p-8">
            <p className="font-display text-xl font-light">Готовы начать?</p>
            <p className="mt-2 text-sm text-ivory/60">Создайте аккаунт — после подтверждения оплаты курс откроется в личном кабинете.</p>
            <LinkButton href="/register" className="mt-6">
              Начать обучение
            </LinkButton>
          </div>
        </div>
        <div className="space-y-3">
          {landing.faq.map((item) => (
            <details key={item.q} className="group glass rounded-2xl px-6 py-5 transition open:bg-ivory/[0.06]">
              <summary className="flex cursor-pointer items-center justify-between gap-6 text-[15px] sm:text-base">
                {item.q}
                <Plus className="size-4 shrink-0 text-ivory/50 transition-transform duration-500 ease-premium group-open:rotate-45" strokeWidth={1.5} />
              </summary>
              <p className="mt-4 text-sm leading-relaxed text-ivory/60">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}
