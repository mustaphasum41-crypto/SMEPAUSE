import { and, eq, lte, sql } from "drizzle-orm";

import { db } from "@/db";
import { appMeta, breakLogs } from "@/db/schema";
import { RESET_HOUR } from "@/lib/config";

/**
 * Operational day key. The office day runs from 07:00 today until 06:59
 * tomorrow, so anything logged before 07:00 belongs to the previous day.
 * Format: YYYY-MM-DD
 */
export function dayKeyFor(date: Date): string {
  const shifted = new Date(date.getTime());
  shifted.setHours(shifted.getHours() - RESET_HOUR, 0, 0, 0);
  const y = shifted.getFullYear();
  const m = `${shifted.getMonth() + 1}`.padStart(2, "0");
  const d = `${shifted.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}



/**
 * Keeps storage in sync with the wall clock:
 *  1. If we crossed the 07:00 boundary the whole history is cleared.
 *  2. Any active break whose timer already elapsed is auto-completed so the
 *     floor spot is released immediately.
 *
 * Returns the current operational day key.
 */
export async function syncDay(): Promise<string> {
  const now = new Date();
  const key = dayKeyFor(now);

  const meta = await db.select().from(appMeta).where(eq(appMeta.id, 1)).limit(1);

  if (meta.length === 0) {
    await db
      .insert(appMeta)
      .values({ id: 1, currentDayKey: key, updatedAt: now })
      .onConflictDoNothing();
  } else if (meta[0].currentDayKey !== key) {
    // New operational day -> full reset of break history.
    await db.delete(breakLogs);
    await db
      .update(appMeta)
      .set({ currentDayKey: key, updatedAt: now })
      .where(eq(appMeta.id, 1));
    return key;
  }

  await db
    .update(breakLogs)
    .set({
      status: "completed",
      endedAt: sql`${breakLogs.endsAt}`,
      durationMinutes: sql`${breakLogs.plannedMinutes}`,
    })
    .where(and(eq(breakLogs.status, "active"), lte(breakLogs.endsAt, now)));

  return key;
}

/** Wipes today's history (admin action / scheduled reset). */
export async function resetHistory(): Promise<void> {
  await db.delete(breakLogs);
}
