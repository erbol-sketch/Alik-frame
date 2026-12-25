"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/card";

const ACCEPT = ["video/mp4", "video/webm", "video/quicktime"];

/** Streams the raw file to the private storage route with upload progress. */
export function VideoUpload({ lessonId, hasVideo }: { lessonId: string; hasVideo: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();

  const upload = (file: File) => {
    if (!ACCEPT.includes(file.type)) {
      setMessage({ ok: false, text: "Поддерживаются MP4, WebM и MOV" });
      return;
    }
    setMessage(null);
    setProgress(0);
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", `/api/admin/lessons/${lessonId}/video`);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => e.lengthComputable && setProgress((e.loaded / e.total) * 100);
    xhr.onload = () => {
      setProgress(null);
      let error = "Ошибка загрузки";
      try {
        error = JSON.parse(xhr.responseText).error ?? error;
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) {
        setMessage({ ok: true, text: "Видео загружено в приватное хранилище" });
        router.refresh();
      } else setMessage({ ok: false, text: error });
    };
    xhr.onerror = () => {
      setProgress(null);
      setMessage({ ok: false, text: "Сеть недоступна, загрузка прервана" });
    };
    xhr.send(file);
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT.join(",")}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload(f);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={progress !== null}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) upload(f);
        }}
        className="flex w-full flex-col items-center gap-3 rounded-glass border border-dashed border-ivory/20 px-6 py-10 text-center transition hover:border-ivory/50 hover:bg-ivory/[0.03] disabled:opacity-60"
      >
        <UploadCloud className="size-8 text-ivory/60" strokeWidth={1.2} />
        <span className="text-sm">{hasVideo ? "Заменить видео" : "Загрузить видео"}</span>
        <span className="text-xs text-ivory/40">Перетащите файл или нажмите · MP4, WebM, MOV · до 8 ГБ</span>
      </button>
      {progress !== null && (
        <div className="mt-4">
          <ProgressBar value={progress} />
          <p className="mt-2 text-xs text-ivory/50">Загрузка… {Math.round(progress)}%</p>
        </div>
      )}
      {message && <p className={`mt-3 text-sm ${message.ok ? "text-success" : "text-[#ff8a85]"}`}>{message.text}</p>}
      {hasVideo && progress === null && <p className={buttonClass("ghost", "sm", "mt-2 pointer-events-none px-0 text-success/80")}>● Видео загружено</p>}
    </div>
  );
}
