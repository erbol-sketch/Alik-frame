import { Aperture } from "lucide-react";
import { landing } from "@/content/landing";
import { Eyebrow, Section, SectionTitle } from "./section";

export function Works() {
  return (
    <Section id="works" className="pt-0 md:pt-0">
      <Eyebrow>Примеры работ</Eyebrow>
      <SectionTitle>Снято на смартфон</SectionTitle>
      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {landing.works.map((w, i) => (
          <figure
            key={w.title}
            className={`group relative aspect-[9/14] overflow-hidden rounded-glass border border-ivory/10 bg-gradient-to-b ${w.tone} ${i === 1 ? "lg:translate-y-12" : ""}`}
          >
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgb(248_244_236/0.14),transparent_55%)] transition duration-700 group-hover:scale-110" />
            <span aria-hidden className="absolute inset-4 rounded-[1.1rem] border border-ivory/10" />
            {w.src ? (
              <video src={w.src} muted loop autoPlay playsInline preload="metadata" className="absolute inset-0 size-full object-cover" />
            ) : (
              <div aria-hidden className="absolute inset-0 grid place-items-center">
                <Aperture className="size-14 text-ivory/20 transition duration-700 ease-premium group-hover:rotate-45 group-hover:text-ivory/40" strokeWidth={0.8} />
              </div>
            )}
            <figcaption className="glass absolute inset-x-4 bottom-4 rounded-2xl px-5 py-4">
              <p className="text-[10px] uppercase tracking-[0.25em] text-ivory/50">{w.tag}</p>
              <p className="mt-1 text-[15px]">{w.title}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}
