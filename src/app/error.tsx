"use client";

import { Button } from "@/components/ui/button";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="font-display text-3xl font-light">Что-то пошло не так</p>
        <p className="mt-3 text-ivory/55">Попробуйте ещё раз. Если ошибка повторяется — обновите страницу.</p>
        <Button onClick={reset} className="mt-8">Повторить</Button>
      </div>
    </main>
  );
}
