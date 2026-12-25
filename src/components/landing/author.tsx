import { Check } from "lucide-react";
import { LogoMark } from "@/components/ui/logo";
import { landing } from "@/content/landing";
import { Eyebrow, Section, SectionTitle } from "./section";

export function Author() {
  const { author } = landing;
  return (
    <Section id="author" tone="light">
      <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-24">
        <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-[2.5rem] bg-midnight">
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#1d3550,transparent_65%)]" />
          <LogoMark className="absolute left-1/2 top-1/2 h-40 -translate-x-1/2 -translate-y-1/2 text-ivory sm:h-52" />
          <div className="glass absolute inset-x-5 bottom-5 rounded-2xl px-5 py-4 text-ivory">
            <p className="font-display text-lg font-light">{author.name}</p>
            <p className="text-xs text-ivory/55">{author.role}</p>
          </div>
        </div>
        <div>
          <Eyebrow tone="light">Автор курса</Eyebrow>
          <SectionTitle>{author.name} — {author.role.toLowerCase()}</SectionTitle>
          <p className="mt-6 text-base leading-relaxed text-midnight/65 sm:text-lg">{author.text}</p>
          <ul className="mt-8 space-y-3">
            {author.facts.map((f) => (
              <li key={f} className="flex items-center gap-4 text-[15px]">
                <span className="grid size-7 place-items-center rounded-full bg-midnight text-ivory">
                  <Check className="size-3.5" strokeWidth={2} />
                </span>
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
