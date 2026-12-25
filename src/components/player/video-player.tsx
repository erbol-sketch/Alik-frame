"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Maximize, Minimize, Pause, Play, RotateCcw, RotateCw, ShieldAlert, Volume2, VolumeX } from "lucide-react";
import { formatDuration } from "@/lib/media";
import { cn } from "@/lib/cn";
import { usePlayback } from "./use-playback";
import { Watermark } from "./watermark";

type Props = {
  lessonId: string;
  watermark: string;
  startAt?: number;
};

const SPEEDS = [1, 1.25, 1.5, 2];

function report(reason: string, lessonId: string) {
  void fetch("/api/security/report", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason, lessonId }),
    keepalive: true,
  }).catch(() => undefined);
}

export function VideoPlayer({ lessonId, watermark, startAt = 0 }: Props) {
  const { src, error, loading, retryable, recover, markHealthy, checkAccess, deny, retry } = usePlayback(lessonId);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const wmRef = useRef<HTMLDivElement>(null);
  const resumeAt = useRef(startAt);
  const lastSaved = useRef(0);
  const hideTimer = useRef<number | undefined>(undefined);
  /** The viewer's intent: true after they pressed play, false after they paused it themselves. */
  const wantPlay = useRef(false);
  /** True while a fresh signed link is being swapped in (expired link). */
  const refreshing = useRef(false);
  /** True once the server refused access: nothing may play until a new full check. */
  const locked = useRef(false);
  const lastCheck = useRef(0);
  const checking = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [pseudoFs, setPseudoFs] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [tampered, setTampered] = useState(false);

  // ─── progress persistence ─────────────────────────────────
  const saveProgress = useCallback(
    (completed = false) => {
      const v = videoRef.current;
      if (!v || !v.duration) return;
      const done = completed || v.currentTime / v.duration > 0.9;
      void fetch(`/api/lessons/${lessonId}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ positionSec: Math.floor(v.currentTime), completed: done }),
        keepalive: true,
      }).catch(() => undefined);
    },
    [lessonId],
  );

  useEffect(() => {
    const onHide = () => saveProgress();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      saveProgress();
    };
  }, [saveProgress]);

  // ─── watermark integrity: removing/hiding it via devtools stops playback ───
  useEffect(() => {
    const id = window.setInterval(() => {
      const el = wmRef.current;
      const v = videoRef.current;
      if (!v || !src) return;
      let ok = Boolean(el && el.isConnected);
      if (ok && el) {
        const cs = getComputedStyle(el);
        const parent = el.parentElement ? getComputedStyle(el.parentElement) : null;
        ok =
          cs.display !== "none" &&
          cs.visibility !== "hidden" &&
          Number(cs.opacity) > 0.1 &&
          el.offsetWidth > 0 &&
          (!parent || (parent.display !== "none" && parent.visibility !== "hidden" && Number(parent.opacity) > 0.1));
      }
      if (!ok && !tampered) {
        v.pause();
        setTampered(true);
        report("watermark_tampered", lessonId);
      }
    }, 1500);
    return () => window.clearInterval(id);
  }, [src, tampered, lessonId]);

  // ─── access heartbeat: stops an open video after block / revoke ───
  /** Stops playback and drops the source so the browser discards what it has buffered. */
  const releaseMedia = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.pause();
    v.removeAttribute("src");
    v.load(); // resets the element: buffered ranges are emptied
  }, []);

  const lockOut = useCallback(
    (message: string, canRetry: boolean) => {
      locked.current = true;
      releaseMedia();
      deny(message, canRetry);
    },
    [releaseMedia, deny],
  );

  const runCheck = useCallback(async () => {
    if (checking.current || locked.current) return;
    checking.current = true;
    const res = await checkAccess();
    checking.current = false;
    if (locked.current) return;
    if (res.ok) lastCheck.current = Date.now();
    else lockOut(res.message, res.retryable);
  }, [checkAccess, lockOut]);

  const hasSrc = Boolean(src);
  useEffect(() => {
    if (!hasSrc) return;
    let active = true;
    let timer: number | undefined;
    lastCheck.current = Date.now(); // the link itself was just issued after a full server check
    const schedule = () => {
      // every 15–20 s, whether the video is playing or paused
      timer = window.setTimeout(async () => {
        await runCheck();
        if (active && !locked.current) schedule();
      }, 15_000 + Math.floor(Math.random() * 5_000));
    };
    schedule();
    // background tabs throttle timers — re-check as soon as the tab is visible again
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastCheck.current > 20_000) void runCheck();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [hasSrc, runCheck]);

  // ─── fullscreen ───────────────────────────────────────────
  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    // The container (not the <video>) goes fullscreen so the watermark stays on top.
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (el.requestFullscreen) await el.requestFullscreen().catch(() => setPseudoFs((v) => !v));
    else setPseudoFs((v) => !v); // iPhone Safari: no element fullscreen API
  }, []);

  // ─── basic controls ───────────────────────────────────────
  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v || tampered || locked.current) return;
    if (v.paused) void v.play().catch(() => undefined);
    else v.pause();
  }, [tampered]);

  const seekBy = useCallback((delta: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + delta));
  }, []);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setControlsVisible(false);
    }, 2800);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === "INPUT" && e.key !== " ") return;
    const map: Record<string, () => void> = {
      " ": togglePlay,
      k: togglePlay,
      ArrowLeft: () => seekBy(-5),
      ArrowRight: () => seekBy(5),
      f: () => void toggleFullscreen(),
      m: () => setMuted((m) => !m),
    };
    const fn = map[e.key];
    if (fn) {
      e.preventDefault();
      fn();
      showControls();
    }
  };

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = volume;
    v.muted = muted;
  }, [volume, muted]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = speed;
  }, [speed]);

  // ─── media events ─────────────────────────────────────────
  const onLoadedMetadata = () => {
    const v = videoRef.current!;
    setDuration(v.duration);
    if (resumeAt.current > 0 && resumeAt.current < v.duration - 3) v.currentTime = resumeAt.current;
    v.playbackRate = speed;
    if (refreshing.current) {
      refreshing.current = false;
      // continue only if the video was actually playing before the link expired
      if (wantPlay.current && !locked.current) void v.play().catch(() => undefined);
    }
  };

  const onTimeUpdate = () => {
    const v = videoRef.current!;
    // A new source starts at 0 until the saved position is restored; a released source reports 0 too.
    if (refreshing.current || locked.current) return;
    setTime(v.currentTime);
    resumeAt.current = v.currentTime;
    if (Math.abs(v.currentTime - lastSaved.current) > 15) {
      lastSaved.current = v.currentTime;
      saveProgress();
    }
  };

  const onError = async () => {
    // Most often an expired signed link — fetch a fresh one and continue from the same second.
    // A refused link (blocked account, revoked access) ends playback instead.
    if (locked.current || refreshing.current) return;
    refreshing.current = true;
    const v = videoRef.current;
    if (v && v.currentTime > 0) resumeAt.current = v.currentTime;
    const current = v?.getAttribute("src");
    const next = await recover();
    if (!next) {
      refreshing.current = false;
      locked.current = true;
      releaseMedia();
      return;
    }
    // React swaps the src attribute; reload manually only if the link happens to be identical.
    if (next === current) videoRef.current?.load();
  };

  const onRetry = () => {
    locked.current = false;
    wantPlay.current = false;
    refreshing.current = true;
    void retry();
  };

  const pct = duration ? (time / duration) * 100 : 0;
  const volPct = muted ? 0 : volume * 100;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseMove={showControls}
      onTouchStart={showControls}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className={cn(
        "group/player relative select-none overflow-hidden bg-black outline-none",
        pseudoFs ? "fixed inset-0 z-[100]" : "aspect-video w-full rounded-glass border border-ivory/10",
        fullscreen && "rounded-none border-0",
      )}
    >
      {src && (
        <video
          ref={videoRef}
          src={src}
          className="absolute inset-0 size-full object-contain"
          playsInline
          preload="metadata"
          disablePictureInPicture
          disableRemotePlayback
          controlsList="nodownload noplaybackrate noremoteplayback"
          draggable={false}
          onClick={togglePlay}
          onPlay={() => {
            wantPlay.current = true;
            setPlaying(true);
            showControls();
            // a long-paused or backgrounded player re-checks access before continuing
            if (Date.now() - lastCheck.current > 20_000) void runCheck();
          }}
          onPause={() => {
            if (!refreshing.current && !locked.current) wantPlay.current = false;
            setPlaying(false);
            setControlsVisible(true);
            saveProgress();
          }}
          onEnded={() => saveProgress(true)}
          onLoadedMetadata={onLoadedMetadata}
          onTimeUpdate={onTimeUpdate}
          onWaiting={() => setBuffering(true)}
          onPlaying={() => {
            setBuffering(false);
            markHealthy();
          }}
          onCanPlay={() => setBuffering(false)}
          onError={onError}
        />
      )}

      <Watermark ref={wmRef} label={watermark} />

      {/* states */}
      {(loading || buffering) && !error && (
        <div className="absolute inset-0 z-10 grid place-items-center">
          <Loader2 className="size-8 animate-spin text-ivory/70" strokeWidth={1.5} />
        </div>
      )}
      {(error || tampered) && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-midnight/90 p-6 text-center">
          <div className="max-w-sm">
            <ShieldAlert className="mx-auto size-9 text-ivory/70" strokeWidth={1.2} />
            <p className="mt-4 text-sm text-ivory/80">
              {tampered ? "Воспроизведение остановлено: изменён защитный слой плеера. Обновите страницу." : error}
            </p>
            {error && retryable && !tampered && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-5 inline-flex h-11 items-center gap-2 rounded-full border border-ivory/25 px-6 text-sm text-ivory transition hover:border-ivory/60 hover:bg-ivory/5"
              >
                <RotateCcw className="size-4" strokeWidth={1.5} /> Повторить
              </button>
            )}
          </div>
        </div>
      )}

      {/* big play button */}
      {src && !playing && !buffering && !error && !tampered && (
        <button
          type="button"
          onClick={togglePlay}
          className="absolute left-1/2 top-1/2 z-10 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-ivory/30 bg-midnight/40 text-ivory backdrop-blur-md transition duration-500 ease-premium hover:scale-110 hover:bg-ivory hover:text-midnight"
          aria-label="Воспроизвести"
        >
          <Play className="ml-1 size-7" strokeWidth={1.3} />
        </button>
      )}

      {/* control bar */}
      {src && !error && (
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3 pb-2 pt-8 transition-opacity sm:pb-3 sm:pt-12 duration-500 sm:px-5",
            controlsVisible ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <div className="flex items-center gap-3">
          <input
            type="range"
            className="af-range block h-6 w-full min-w-0 flex-1 sm:h-4"
            min={0}
            max={duration || 0}
            step={0.1}
            value={time}
            onChange={(e) => {
              const v = videoRef.current;
              if (v) v.currentTime = Number(e.target.value);
            }}
            style={{ "--fill": `${pct}%` } as React.CSSProperties}
            aria-label="Перемотка"
          />
            <span className="shrink-0 whitespace-nowrap font-mono text-[11px] tabular-nums text-ivory/75 sm:hidden">
              {formatDuration(time)} / {formatDuration(duration)}
            </span>
          </div>
          <div className="flex items-center justify-between text-ivory sm:mt-1 sm:justify-start sm:gap-2">
            <CtrlButton onClick={togglePlay} label={playing ? "Пауза" : "Воспроизвести"}>
              {playing ? <Pause className="size-5" strokeWidth={1.5} /> : <Play className="size-5" strokeWidth={1.5} />}
            </CtrlButton>
            <CtrlButton onClick={() => seekBy(-10)} label="Назад 10 секунд">
              <RotateCcw className="size-4" strokeWidth={1.5} />
            </CtrlButton>
            <CtrlButton onClick={() => seekBy(10)} label="Вперёд 10 секунд">
              <RotateCw className="size-4" strokeWidth={1.5} />
            </CtrlButton>
            <div className="group/vol flex items-center">
              <CtrlButton onClick={() => setMuted((m) => !m)} label={muted ? "Включить звук" : "Выключить звук"}>
                {muted || volume === 0 ? <VolumeX className="size-4" strokeWidth={1.5} /> : <Volume2 className="size-4" strokeWidth={1.5} />}
              </CtrlButton>
              <input
                type="range"
                className="af-range hidden h-4 w-0 opacity-0 transition-all duration-300 group-hover/vol:w-20 group-hover/vol:opacity-100 focus:w-20 focus:opacity-100 sm:block"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setVolume(Number(e.target.value));
                  setMuted(Number(e.target.value) === 0);
                }}
                style={{ "--fill": `${volPct}%` } as React.CSSProperties}
                aria-label="Громкость"
              />
            </div>
            <span className="ml-1 hidden whitespace-nowrap font-mono text-xs tabular-nums text-ivory/75 sm:inline">
              {formatDuration(time)} / {formatDuration(duration)}
            </span>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length]!)}
                className="h-11 min-w-11 rounded-full px-2 font-mono text-xs sm:h-9 sm:px-3 text-ivory/80 transition hover:bg-ivory/10"
                aria-label="Скорость воспроизведения"
              >
                {speed}×
              </button>
              <CtrlButton onClick={() => void toggleFullscreen()} label={fullscreen || pseudoFs ? "Выйти из полноэкранного режима" : "Во весь экран"}>
                {fullscreen || pseudoFs ? <Minimize className="size-4" strokeWidth={1.5} /> : <Maximize className="size-4" strokeWidth={1.5} />}
              </CtrlButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CtrlButton({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="grid size-11 shrink-0 place-items-center rounded-full transition hover:bg-ivory/10 sm:size-9">
      {children}
    </button>
  );
}
