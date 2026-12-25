import "server-only";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { randomToken } from "@/lib/security/crypto";
import { env } from "@/lib/env";

/**
 * Private file storage. Files live OUTSIDE /public and are never reachable by URL:
 * they are only streamed by route handlers after a permission check.
 *
 * To move to a managed video platform (Mux / Cloudflare Stream with signed playback + DRM)
 * implement the same interface and switch VIDEO_STORAGE_DRIVER.
 */
export interface PrivateStorage {
  write(key: string, body: ReadableStream<Uint8Array>, maxBytes: number): Promise<{ size: number }>;
  size(key: string): Promise<number | null>;
  read(key: string, range?: { start: number; end: number }): ReadableStream<Uint8Array>;
  remove(key: string): Promise<void>;
}

export type StorageFolder = "videos" | "covers";

export const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};
export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MIME_BY_EXT: Record<string, string> = Object.fromEntries(
  Object.entries({ ...VIDEO_TYPES, ...IMAGE_TYPES }).map(([m, e]) => [e, m]),
);

const KEY_RE = /^(videos|covers)\/[A-Za-z0-9_-]{16,64}\.(mp4|webm|mov|jpg|png|webp)$/;

export function isValidKey(key: string): boolean {
  return KEY_RE.test(key);
}

export function newKey(folder: StorageFolder, ext: string): string {
  return `${folder}/${randomToken(18)}.${ext}`;
}

export function mimeForKey(key: string): string {
  return MIME_BY_EXT[key.split(".").pop() ?? ""] ?? "application/octet-stream";
}

class SizeLimitError extends Error {}

class LocalStorage implements PrivateStorage {
  private root = path.resolve(env().STORAGE_DIR);

  private resolve(key: string): string {
    if (!isValidKey(key)) throw new Error("Invalid storage key");
    const full = path.resolve(this.root, key);
    if (!full.startsWith(this.root + path.sep)) throw new Error("Path traversal blocked");
    return full;
  }

  async write(key: string, body: ReadableStream<Uint8Array>, maxBytes: number) {
    const target = this.resolve(key);
    await mkdir(path.dirname(target), { recursive: true });
    const tmp = `${target}.part`;
    let size = 0;
    const limiter = new Transform({
      transform(chunk: Buffer, _enc, cb) {
        size += chunk.length;
        if (size > maxBytes) cb(new SizeLimitError("File too large"));
        else cb(null, chunk);
      },
    });
    try {
      await pipeline(Readable.fromWeb(body as import("node:stream/web").ReadableStream), limiter, createWriteStream(tmp));
      await rename(tmp, target);
      return { size };
    } catch (e) {
      await rm(tmp, { force: true });
      if (e instanceof SizeLimitError) throw new Error(`Файл больше допустимого размера`);
      throw e;
    }
  }

  async size(key: string) {
    try {
      return (await stat(this.resolve(key))).size;
    } catch {
      return null;
    }
  }

  read(key: string, range?: { start: number; end: number }) {
    const stream = createReadStream(this.resolve(key), range ? { start: range.start, end: range.end } : undefined);
    return Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>;
  }

  async remove(key: string) {
    if (!isValidKey(key)) return;
    await rm(this.resolve(key), { force: true });
  }
}

let instance: PrivateStorage | null = null;
export function storage(): PrivateStorage {
  instance ??= new LocalStorage();
  return instance;
}

/** Checks file signature so a renamed executable cannot be uploaded as an image/video. */
export function sniffMime(head: Uint8Array): string | null {
  const b = (i: number) => head[i];
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return "image/jpeg";
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) return "image/png";
  if (b(0) === 0x52 && b(1) === 0x49 && b(2) === 0x46 && b(3) === 0x46 && b(8) === 0x57 && b(9) === 0x45) return "image/webp";
  if (b(0) === 0x1a && b(1) === 0x45 && b(2) === 0xdf && b(3) === 0xa3) return "video/webm";
  const ftyp = String.fromCharCode(b(4) ?? 0, b(5) ?? 0, b(6) ?? 0, b(7) ?? 0);
  if (ftyp === "ftyp") {
    const brand = String.fromCharCode(b(8) ?? 0, b(9) ?? 0, b(10) ?? 0, b(11) ?? 0);
    return brand.startsWith("qt") ? "video/quicktime" : "video/mp4";
  }
  return null;
}
