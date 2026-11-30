import { asc, desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { breakLogs, smes } from "@/db/schema";
import { isAdminRequest } from "@/lib/auth";
import { SEED_SMES, type StateDto } from "@/lib/config";
import { syncDay } from "@/lib/day";
import { toBreakDto } from "@/lib/http";

/** Seeds a starter roster the very first time the app is used. */
async function ensureSeeded(): Promise<void> {
  const rows = await db.select({ n: sql<number>`count(*)::int` }).from(smes);
  if ((rows[0]?.n ?? 0) > 0) return;
  await db
    .insert(smes)
    .values(SEED_SMES.map((name) => ({ name })))
    .onConflictDoNothing();
}

/** Full snapshot used by the dashboard (also applies the 07:00 daily reset). */
export async function loadState(): Promise<StateDto> {
  await ensureSeeded();
  const dayKey = await syncDay();

  const [smeRows, breakRows, admin] = await Promise.all([
    db.select().from(smes).orderBy(asc(smes.name)),
    db
      .select()
      .from(breakLogs)
      .where(eq(breakLogs.dayKey, dayKey))
      .orderBy(desc(breakLogs.startedAt), desc(breakLogs.id)),
    isAdminRequest(),
  ]);

  return {
    dayKey,
    serverTime: Date.now(),
    smes: smeRows.map((row) => ({ id: row.id, name: row.name })),
    breaks: breakRows.map(toBreakDto),
    admin,
  };
}
