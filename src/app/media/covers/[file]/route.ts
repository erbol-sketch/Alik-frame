import { isValidKey, mimeForKey, storage } from "@/lib/video/storage";

/** Course / lesson cover images. Covers are marketing material, so they are public, but served only from the covers folder. */
export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const key = `covers/${file}`;
  if (!isValidKey(key)) return new Response(null, { status: 404 });
  const size = await storage().size(key);
  if (size === null) return new Response(null, { status: 404 });
  return new Response(storage().read(key), {
    headers: {
      "Content-Type": mimeForKey(key),
      "Content-Length": String(size),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
