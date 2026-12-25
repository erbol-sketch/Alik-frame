"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Horizontal menu for the mobile / tablet top bar. When items do not fit it shows
 * edge fades and arrow buttons, and keeps the active item scrolled into view.
 */
export function ScrollNav({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const [edges, setEdges] = useState({ left: false, right: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pathname, update]);

  const scrollBy = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.6, behavior: "smooth" });

  return (
    <div className="relative">
      <nav
        ref={ref}
        onScroll={update}
        aria-label={label}
        className="flex gap-1 overflow-x-auto scroll-px-4 px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </nav>
      <EdgeButton side="left" visible={edges.left} onClick={() => scrollBy(-1)} />
      <EdgeButton side="right" visible={edges.right} onClick={() => scrollBy(1)} />
    </div>
  );
}

function EdgeButton({ side, visible, onClick }: { side: "left" | "right"; visible: boolean; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      tabIndex={-1}
      aria-label={side === "left" ? "Прокрутить меню назад" : "Прокрутить меню вперёд"}
      className={cn(
        "absolute top-0 bottom-3 flex w-12 items-center transition-opacity duration-300",
        side === "left"
          ? "left-0 justify-start bg-gradient-to-r from-midnight via-midnight/85 to-transparent pl-1.5"
          : "right-0 justify-end bg-gradient-to-l from-midnight via-midnight/85 to-transparent pr-1.5",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <Icon className="size-5 text-ivory/80" strokeWidth={1.5} />
    </button>
  );
}
