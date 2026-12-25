import { landing } from "@/content/landing";
import { landingIcons } from "./icons";
import { Eyebrow, Section, SectionTitle } from "./section";

export function About() {
  return (
    <Section id="about" tone="light">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <div>
          <Eyebrow tone="light">О курсе</Eyebrow>
          <SectionTitle>{landing.about.title}</SectionTitle>
          <p className="mt-6 max-w-md text-base leading-relaxed text-midnight/65 sm:text-lg">{landing.about.text}</p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {landing.benefits.map((b, i) => {
            const Icon = landingIcons[b.icon];
            return (
              <li
                key={b.title}
                className="group glass-light rounded-glass p-7 transition-all duration-500 ease-premium hover:-translate-y-1.5 hover:shadow-[0_30px_70px_-35px_rgb(13_27_42/0.5)]"
              >
                <div className="flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-2xl bg-midnight text-ivory transition-transform duration-500 group-hover:rotate-[-6deg]">
                    <Icon className="size-5" strokeWidth={1.4} />
                  </span>
                  <span className="font-display text-sm text-midnight/25">0{i + 1}</span>
                </div>
                <h3 className="mt-8 text-lg font-semibold">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-midnight/60">{b.text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
