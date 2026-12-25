import "server-only";
import { cache } from "react";
import type { AppSettings } from "@prisma/client";
import { db } from "@/lib/db";

export const getSettings = cache(async (): Promise<AppSettings> => {
  return db.appSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
});
