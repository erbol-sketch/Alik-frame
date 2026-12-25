"use client";

import { forwardRef, useEffect, useState } from "react";

type Props = { label: string };

const POSITIONS = () => ({ top: 8 + Math.random() * 74, left: 6 + Math.random() * 62 });

/**
 * Personal moving watermark (email + user id + time). It makes leaked recordings traceable
 * to the account. It's a deterrent, not a technical block — the browser cannot prevent screen capture.
 */
export const Watermark = forwardRef<HTMLDivElement, Props>(function Watermark({ label }, ref) {
  const [pos, setPos] = useState({ top: 12, left: 10 });
  const [stamp, setStamp] = useState("");

  useEffect(() => {
    const tick = () => {
      setPos(POSITIONS());
      setStamp(new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date()));
    };
    tick();
    const id = window.setInterval(tick, 6000 + Math.random() * 3000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden">
      {/* faint tiled layer — survives cropping of a single corner */}
      <div
        className="absolute -inset-1/4 rotate-[-18deg] opacity-[0.06]"
        style={{
          backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(
            `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='120'><text x='0' y='60' fill='white' font-family='Arial' font-size='14'>${label.replace(/[<>&'"]/g, "")}</text></svg>`,
          )}")`,
        }}
      />
      {/* moving, clearly visible layer */}
      <div
        ref={ref}
        data-wm="1"
        className="absolute whitespace-nowrap rounded-md px-2 py-1 font-mono text-[11px] text-white/35 transition-all duration-[2500ms] ease-in-out sm:text-xs"
        style={{ top: `${pos.top}%`, left: `${pos.left}%`, textShadow: "0 0 4px rgb(0 0 0 / 0.4)" }}
      >
        {label} · {stamp}
      </div>
    </div>
  );
});
