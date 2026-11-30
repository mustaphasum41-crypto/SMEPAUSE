import { eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { smes } from "@/db/schema";
import { isAdminRequest } from "@/lib/auth";
import { ApiError, jsonFail, jsonOk, readJson } from "@/lib/http";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

interface AddBody {
  name?: string;
}

export async function POST(req: Request) {
  try {
    if (!(await isAdminRequest())) {
      throw new ApiError(401, "UNAUTHORIZED", "Admin access required.");
    }

    const body = await readJson<AddBody>(req);
    const name = (body.name ?? "").trim().replace(/\s+/g, " ");

    if (name.length < 2) {
      throw new ApiError(400, "INVALID_NAME", "Please enter a name with at least 2 characters.");
    }
    if (name.length > 120) {
      throw new ApiError(400, "INVALID_NAME", "That name is too long (max 120 characters).");
    }

    const [dupe] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(smes)
      .where(sql`lower(${smes.name}) = lower(${name})`);
    if ((dupe?.n ?? 0) > 0) {
      throw new ApiError(409, "DUPLICATE", `${name} is already on the roster.`);
    }

    const [row] = await db.insert(smes).values({ name }).returning();

    return jsonOk({ sme: { id: row.id, name: row.name }, state: await loadState() }, { status: 201 });
  } catch (error) {
    return jsonFail(error, "Unable to add the SME");
  }
}

export async function DELETE(req: Request) {
  try {
    if (!(await isAdminRequest())) {
      throw new ApiError(401, "UNAUTHORIZED", "Admin access required.");
    }
    const body = await readJson<{ id?: number }>(req);
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ApiError(400, "INVALID_SME", "Missing SME reference.");
    }
    await db.delete(smes).where(eq(smes.id, id));
    return jsonOk({ state: await loadState() });
  } catch (error) {
    return jsonFail(error, "Unable to remove the SME");
  }
}
