import "server-only";
import { assertAdmin, AuthError } from "@/lib/auth/guards";
import type { AuthContext } from "@/lib/auth/session";
import type { FormState } from "@/lib/validation/form";
import { IMAGE_TYPES, newKey, sniffMime, storage } from "@/lib/video/storage";

/** Every admin action goes through this: role is re-checked on the server from the DB session. */
export async function withAdmin(fn: (auth: AuthContext) => Promise<FormState>): Promise<FormState> {
  let auth: AuthContext;
  try {
    auth = await assertAdmin();
  } catch (e) {
    if (e instanceof AuthError) return { error: "Недостаточно прав" };
    throw e;
  }
  return fn(auth);
}

const MAX_COVER = 5 * 1024 * 1024;

/** Validates and stores an uploaded cover image. Returns the storage key, null when no file, or throws a user-facing error. */
export async function saveCover(file: FormDataEntryValue | null): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_COVER) throw new Error("Обложка больше 5 МБ");
  const ext = IMAGE_TYPES[file.type];
  if (!ext) throw new Error("Обложка должна быть JPG, PNG или WebP");
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (sniffMime(head) !== file.type) throw new Error("Файл обложки повреждён или не является изображением");
  const key = newKey("covers", ext);
  await storage().write(key, file.stream(), MAX_COVER);
  return key;
}

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya", ә: "a", ғ: "g", қ: "q", ң: "n", ө: "o", ұ: "u", ү: "u", һ: "h", і: "i",
};

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .split("")
      .map((c) => TRANSLIT[c] ?? c)
      .join("")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "course"
  );
}
