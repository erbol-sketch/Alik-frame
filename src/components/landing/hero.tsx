import { ArrowRight } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { landing } from "@/content/landing";

export function Hero() {
  const { hero } = landing;
  return (
    <section className="grain relative overflow-hidden bg-midnight px-5 pb-20 pt-36 sm:px-8 md:pb-28 md:pt-44">
      {/* ambient light */}
      <div aria-hidden className="pointer-events-none absolute -left-40 top-10 size-[38rem] rounded-full bg-[#1d3550] opacity-60 blur-[140px]" />
      <div aria-hidden className="pointer-events-none absolute -right-20 bottom-0 size-[30rem] rounded-full bg-ivory/10 blur-[160px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-[1.15fr_1fr]">
        <div className="animate-fade-up">
          <p className="inline-flex items-center gap-3 rounded-full border border-ivory/15 px-4 py-2 text-[11px] uppercase tracking-[0.28em] text-ivory/65">
            <span className="size-1.5 animate-rec rounded-full bg-rec" aria-hidden />
            {hero.eyebrow}
          </p>
          <h1 className="mt-8 font-display text-[2.6rem] font-light leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl xl:text-[5.4rem]">
            {hero.title[0]}
            <br />
            <span className="text-ivory/45">{hero.title[1]}</span>
          </h1>
          <p className="mt-8 max-w-xl text-base leading-relaxed text-ivory/65 sm:text-lg">{hero.text}</p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/register" size="lg">
              Начать обучение <ArrowRight className="size-4" strokeWidth={1.5} />
            </LinkButton>
            <LinkButton href="/#program" variant="outline" size="lg">
              Смотреть программу
            </LinkButton>
          </div>
          <dl className="mt-14 grid max-w-lg grid-cols-3 gap-6 border-t border-ivory/10 pt-8">
            {hero.stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-display text-2xl font-light sm:text-3xl">{s.value}</dd>
                <dd className="mt-1 text-xs text-ivory/50">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <Viewfinder />
      </div>
    </section>
  );
}

/** Decorative camera-viewfinder composition echoing the logo. */
function Viewfinder() {
  return (
    <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:200ms] lg:max-w-none">
      <div className="glass relative aspect-[4/5] overflow-hidden rounded-[2.2rem] p-6">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgb(248_244_236/0.16),transparent_60%),linear-gradient(160deg,#1d3550_0%,#0d1b2a_70%)]" />
        {/* Public promo clip: muted autoplay loop (browsers only autoplay without sound). Not a course video. */}
        <video
          aria-hidden
          className="pointer-events-none absolute inset-0 size-full object-cover object-[50%_30%]"
          src="/hero.mp4"
          poster="/hero-poster.jpg"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
        />
        {/* soft shade so the viewfinder labels stay readable over the footage */}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-midnight/45 via-transparent to-midnight/55" />
        {/* rule of thirds */}
        <div aria-hidden className="absolute inset-6 grid grid-cols-3 grid-rows-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="border-[0.5px] border-ivory/[0.07]" />
          ))}
        </div>
        {/* frame corners */}
        {["left-5 top-5 border-l border-t rounded-tl-xl", "right-5 top-5 border-r border-t rounded-tr-xl", "left-5 bottom-5 border-l border-b rounded-bl-xl", "right-5 bottom-5 border-r border-b rounded-br-xl"].map((c) => (
          <span key={c} aria-hidden className={`absolute size-10 border-ivory/60 ${c}`} />
        ))}
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-center justify-between px-3 pt-2 text-[11px] tracking-[0.2em] text-ivory/70">
            <span className="flex items-center gap-2">
              <span className="size-2 animate-rec rounded-full bg-rec" /> REC
            </span>
            <span className="font-mono">00:12:48:06</span>
          </div>
          <div className="flex items-end justify-between px-3 pb-2 text-[10px] uppercase tracking-[0.2em] text-ivory/55">
            <span>4K · 24 fps</span>
            <span>ISO 100 · 1/50</span>
          </div>
        </div>
      </div>
      <div className="glass absolute -bottom-14 -left-2 rounded-2xl px-5 py-4 sm:-left-10">
        <p className="text-[10px] uppercase tracking-[0.25em] text-ivory/50">Следующий урок</p>
        <p className="mt-1 text-sm">Свет и композиция</p>
      </div>
    </div>
  );
}
