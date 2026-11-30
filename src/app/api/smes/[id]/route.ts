import { eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { breakLogs, smes } from "@/db/schema";
import { isAdminRequest } from "@/lib/auth";
import { ApiError, jsonFail, jsonOk } from "@/lib/http";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdminRequest())) {
      throw new ApiError(401, "UNAUTHORIZED", "Admin access required.");
    }
    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ApiError(400, "INVALID_SME", "Missing SME reference.");
    }

    const [sme] = await db.select().from(smes).where(eq(smes.id, id)).limit(1);
    if (!sme) {
      throw new ApiError(404, "SME_NOT_FOUND", "That SME is not on the roster.");
    }

    // Release the floor spot if this person is away right now.
    await db
      .update(breakLogs)
      .set({ status: "completed", endedAt: sql`now()`, endedByName: "Admin", forced: true })
      .where(sql`${breakLogs.smeId} = ${id} and ${breakLogs.status} = 'active'`);

    await db.delete(smes).where(eq(smes.id, id));
    return jsonOk({ removed: sme.name, state: await loadState() });
  } catch (error) {
    return jsonFail(error, "Unable to remove the SME");
  }
}
