import { and, count, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { breakLogs, smes } from "@/db/schema";
import { BREAK_TYPES, FLOOR_CAPACITY, isBreakType, isFloor } from "@/lib/config";
import { syncDay } from "@/lib/day";
import { ApiError, jsonFail, jsonOk, readJson, toBreakDto } from "@/lib/http";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

interface StartBody {
  smeId?: number;
  breakType?: string;
  floor?: number;
  requestedById?: number;
}

export async function POST(req: Request) {
  try {
    const body = await readJson<StartBody>(req);
    const smeId = Number(body.smeId);
    const breakType = body.breakType;
    const floor = Number(body.floor);

    if (!Number.isInteger(smeId) || smeId <= 0) {
      throw new ApiError(400, "INVALID_SME", "Please select an SME from the roster.");
    }
    if (!isBreakType(breakType)) {
      throw new ApiError(400, "INVALID_TYPE", "Please choose a break type.");
    }
    if (!isFloor(floor)) {
      throw new ApiError(400, "INVALID_FLOOR", "Please select the 3rd or 4th floor.");
    }

    const roster = await db.select().from(smes).orderBy(smes.name);
    const target = roster.find((s) => s.id === smeId);
    if (!target) {
      throw new ApiError(404, "SME_NOT_FOUND", "That SME is no longer on the roster.");
    }

    const requestedById = Number(body.requestedById);
    const requester =
      roster.find((s) => s.id === requestedById && requestedById !== smeId) ?? target;

    const dayKey = await syncDay();
    const now = new Date();
    const minutes = BREAK_TYPES[breakType].minutes;

    const created = await db.transaction(async (tx) => {
      // Serialise concurrent requests for the same floor so capacity can never
      // be exceeded by two people booking at the same instant.
      await tx.execute(sql`select pg_advisory_xact_lock(${floor})`);

      const [spot] = await tx
        .select({ n: count() })
        .from(breakLogs)
        .where(
          and(
            eq(breakLogs.dayKey, dayKey),
            eq(breakLogs.floor, floor),
            eq(breakLogs.status, "active"),
          ),
        );

      if ((spot?.n ?? 0) >= FLOOR_CAPACITY) {
        throw new ApiError(
          409,
          "FLOOR_FULL",
          `This floor is currently at full capacity (${FLOOR_CAPACITY}/${FLOOR_CAPACITY}). Please wait until a colleague returns or select the other floor.`,
        );
      }

      const [busy] = await tx
        .select()
        .from(breakLogs)
        .where(
          and(
            eq(breakLogs.dayKey, dayKey),
            eq(breakLogs.status, "active"),
            sql`(${breakLogs.smeId} = ${target.id} or ${breakLogs.requestedById} = ${requester.id})`,
          ),
        )
        .limit(1);

      if (busy) {
        throw new ApiError(
          409,
          "ALREADY_ON_BREAK",
          `${busy.smeName} is already on a break right now. Return from that break first.`,
        );
      }

      const [row] = await tx
        .insert(breakLogs)
        .values({
          smeId: target.id,
          smeName: target.name,
          requestedById: requester.id === target.id ? null : requester.id,
          requestedByName: requester.id === target.id ? null : requester.name,
          breakType,
          floor,
          startedAt: now,
          endsAt: new Date(now.getTime() + minutes * 60_000),
          plannedMinutes: minutes,
          status: "active",
          dayKey,
        })
        .returning();

      return row;
    });

    return jsonOk({ break: toBreakDto(created), state: await loadState() }, { status: 201 });
  } catch (error) {
    return jsonFail(error, "Unable to start the break");
  }
}
