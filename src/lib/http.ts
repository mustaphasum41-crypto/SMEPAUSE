import { NextResponse } from "next/server";

import type { BreakDto } from "@/lib/config";
import type { BreakLogRow } from "@/db/schema";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function jsonOk<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true, data }, init);
}

export function jsonFail(error: unknown, fallback = "Something went wrong"): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { ok: false, code: error.code, error: error.message },
      { status: error.status },
    );
  }
  console.error("[api]", error);
  return NextResponse.json(
    { ok: false, code: "SERVER_ERROR", error: fallback },
    { status: 500 },
  );
}

export async function readJson<T>(req: Request): Promise<Partial<T>> {
  try {
    return (await req.json()) as Partial<T>;
  } catch {
    return {};
  }
}

export function toBreakDto(row: BreakLogRow): BreakDto {
  return {
    id: row.id,
    smeId: row.smeId,
    smeName: row.smeName,
    requestedById: row.requestedById,
    requestedByName: row.requestedByName,
    breakType: row.breakType,
    floor: row.floor,
    startedAt: row.startedAt.getTime(),
    endsAt: row.endsAt.getTime(),
    endedAt: row.endedAt ? row.endedAt.getTime() : null,
    plannedMinutes: row.plannedMinutes,
    durationMinutes: row.durationMinutes,
    status: row.status,
    endedByName: row.endedByName,
    forced: row.forced,
  };
}
