"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type State = { src: string | null; error: string | null; loading: boolean; retryable: boolean };

export type AccessCheck = { ok: true } | { ok: false; message: string; retryable: boolean };

function messageFor(status: number, fallback?: string): string {
  if (status === 401) return "Сессия завершена. Войдите снова.";
  if (status === 403) return "Доступ к уроку закрыт.";
  if (status === 404) return "Урок недоступен.";
  if (status === 429) return "Слишком много запросов. Подождите немного.";
  return fallback ?? "Не удалось загрузить видео.";
}

/** Requests short-lived signed playback links from the server. The real file location is never known to the client. */
export function usePlayback(lessonId: string) {
  const [state, setState] = useState<State>({ src: null, error: null, loading: true, retryable: false });
  const retries = useRef(0);

  const request = useCallback(
    async (refresh: boolean) => {
      let res: Response;
      try {
        res = await fetch(`/api/lessons/${lessonId}/playback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh }),
          cache: "no-store",
        });
      } catch {
        setState({ src: null, error: "Нет соединения с сервером.", loading: false, retryable: true });
        return null;
      }
      const data = (await res.json().catch(() => ({}))) as { src?: string; error?: string };
      if (!res.ok || !data.src) {
        // 401/403/404 are final decisions of the server; anything else may be transient.
        const final = res.status === 401 || res.status === 403 || res.status === 404;
        setState({ src: null, error: messageFor(res.status, data.error), loading: false, retryable: !final });
        return null;
      }
      setState({ src: data.src, error: null, loading: false, retryable: false });
      return data.src;
    },
    [lessonId],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch of the playback link
    void request(false);
  }, [request]);

  /** Called when the media element fails (usually an expired link). Gets a fresh link, at most 3 times in a row. */
  const recover = useCallback(async () => {
    if (retries.current >= 3) {
      setState((s) => ({ ...s, src: null, error: "Воспроизведение прервано. Обновите страницу.", retryable: true }));
      return null;
    }
    retries.current += 1;
    return request(true);
  }, [request]);

  const markHealthy = useCallback(() => {
    retries.current = 0;
  }, []);

  /** Server-side access heartbeat. Fails closed: network errors count as "no access". */
  const checkAccess = useCallback(async (): Promise<AccessCheck> => {
    try {
      const res = await fetch(`/api/lessons/${lessonId}/access`, { method: "POST", cache: "no-store" });
      if (res.ok) return { ok: true };
      const final = res.status === 401 || res.status === 403 || res.status === 404;
      return { ok: false, message: messageFor(res.status, "Не удалось проверить доступ к уроку."), retryable: !final };
    } catch {
      return { ok: false, message: "Не удалось проверить доступ к уроку. Проверьте соединение.", retryable: true };
    }
  }, [lessonId]);

  /** Drops the link: the <video> element is unmounted and the error overlay is shown. */
  const deny = useCallback((message: string, retryable: boolean) => {
    setState({ src: null, error: message, loading: false, retryable });
  }, []);

  /** Manual retry after a transient failure: a full server check and a new link. */
  const retry = useCallback(() => {
    retries.current = 0;
    setState({ src: null, error: null, loading: true, retryable: false });
    return request(true);
  }, [request]);

  return { ...state, recover, markHealthy, checkAccess, deny, retry };
}
