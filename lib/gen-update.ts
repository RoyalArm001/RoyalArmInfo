import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { Bridge } from "./gen-share";

export const GEN_UPDATE_NOTICE_KEY = "gen-update-notice:v1";

function resolveBuildId(): string {
  const envSha =
    process.env.VERCEL_GIT_COMMIT_SHA?.trim() ||
    process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.trim() ||
    process.env.GEN_BUILD_ID?.trim();
  if (envSha) return envSha.slice(0, 24);
  try {
    const buildIdFile = path.join(process.cwd(), ".next", "BUILD_ID");
    if (existsSync(buildIdFile)) {
      const val = readFileSync(buildIdFile, "utf8").trim();
      if (val) return val.slice(0, 24);
    }
  } catch {}
  return "dev-local";
}

export const GEN_BUILD_ID = resolveBuildId();

export type GenUpdateNotice = {
  active: boolean;
  phase: "idle" | "preparing";
  message: string;
  startedAt: number | null;
  expiresAt: number | null;
  updatedBy: string;
};

export const updateNoticeSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("announce"),
    message: z.string().trim().max(240).optional(),
    minutes: z.number().int().min(1).max(30).optional(),
  }),
  z.object({
    action: z.literal("clear"),
  }),
]);

export type UpdateNoticeAction = z.infer<typeof updateNoticeSchema>;

const IDLE_NOTICE: GenUpdateNotice = {
  active: false,
  phase: "idle",
  message: "",
  startedAt: null,
  expiresAt: null,
  updatedBy: "",
};

export function sanitizeUpdateNotice(raw: unknown, now = Date.now()): GenUpdateNotice {
  if (!raw || typeof raw !== "object") return { ...IDLE_NOTICE };
  const r = raw as Record<string, unknown>;
  if (r.active !== true) return { ...IDLE_NOTICE };
  const expiresAt = typeof r.expiresAt === "number" && Number.isFinite(r.expiresAt) ? r.expiresAt : null;
  if (!expiresAt || expiresAt <= now) return { ...IDLE_NOTICE };
  const startedAt = typeof r.startedAt === "number" && Number.isFinite(r.startedAt) ? r.startedAt : now;
  const message = String(r.message || "").trim().slice(0, 240);
  const updatedBy = String(r.updatedBy || "").trim().slice(0, 80);
  return {
    active: true,
    phase: "preparing",
    message: message || "Համակարգում կատարվում է թարմացում, խնդրում ենք սպասել…",
    startedAt,
    expiresAt,
    updatedBy,
  };
}

export async function readUpdateNotice(db: Bridge): Promise<GenUpdateNotice> {
  try {
    const res = await db("push.get_setting", { key: GEN_UPDATE_NOTICE_KEY });
    return sanitizeUpdateNotice(res?.value);
  } catch {
    return { ...IDLE_NOTICE };
  }
}

export async function writeUpdateNotice(
  db: Bridge,
  actorName: string,
  input: UpdateNoticeAction,
  now = Date.now(),
): Promise<GenUpdateNotice> {
  if (input.action === "clear") {
    await db("push.set_setting", { key: GEN_UPDATE_NOTICE_KEY, value: null });
    return { ...IDLE_NOTICE };
  }
  const minutes = input.minutes ?? 5;
  const notice: GenUpdateNotice = {
    active: true,
    phase: "preparing",
    message:
      String(input.message || "").trim().slice(0, 240) ||
      "Համակարգում կատարվում է թարմացում, խնդրում ենք սպասել…",
    startedAt: now,
    expiresAt: now + minutes * 60_000,
    updatedBy: String(actorName || "admin").trim().slice(0, 80),
  };
  await db("push.set_setting", { key: GEN_UPDATE_NOTICE_KEY, value: notice });
  return notice;
}
