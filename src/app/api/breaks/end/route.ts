import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { breakLogs } from "@/db/schema";
import { isAdminRequest } from "@/lib/auth";
import { ApiError, jsonFail, jsonOk, readJson } from "@/lib/http";
import { minutesBetween } from "@/lib/format";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

interface EndBody {
  breakId?: number;
  actorSmeId?: number;
  force?: boolean;
}

export async function POST(req: Request) {
  try {
    const body = await readJson<EndBody>(req);
    const breakId = Number(body.breakId);
    if (!Number.isInteger(breakId) || breakId <= 0) {
      throw new ApiError(400, "INVALID_BREAK", "Missing break reference.");
    }

    const force = body.force === true;
    const admin = await isAdminRequest();
    if (force && !admin) {
      throw new ApiError(403, "FORBIDDEN", "Only an admin can force-end a break.");
    }

    const [row] = await db
      .select()
      .from(breakLogs)
      .where(and(eq(breakLogs.id, breakId), eq(breakLogs.status, "active")))
      .limit(1);

    if (!row) {
      throw new ApiError(404, "BREAK_NOT_FOUND", "That break is no longer active.");
    }

    const actorSmeId = Number(body.actorSmeId);
    const isOwner = actorSmeId === row.smeId || actorSmeId === row.requestedById;
    if (!admin && !isOwner) {
      throw new ApiError(
        403,
        "FORBIDDEN",
        "Only the SME on break (or an admin) can end this break.",
      );
    }

    const now = new Date();
    const [updated] = await db
      .update(breakLogs)
      .set({
        status: "completed",
        endedAt: now,
        durationMinutes: minutesBetween(row.startedAt.getTime(), now.getTime()),
        endedByName: admin && !isOwner ? "Admin" : row.smeName,
        forced: admin && !isOwner,
      })
      .where(eq(breakLogs.id, breakId))
      .returning();

    return jsonOk({
      break: {
        id: updated.id,
        status: updated.status,
        durationMinutes: updated.durationMinutes,
      },
      state: await loadState(),
    });
  } catch (error) {
    return jsonFail(error, "Unable to end the break");
  }
}
