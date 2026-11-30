import { isAdminRequest } from "@/lib/auth";
import { ApiError, jsonFail, jsonOk } from "@/lib/http";
import { resetHistory } from "@/lib/day";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    if (!(await isAdminRequest())) {
      throw new ApiError(401, "UNAUTHORIZED", "Admin access required.");
    }
    await resetHistory();
    return jsonOk({ state: await loadState() });
  } catch (error) {
    return jsonFail(error, "Unable to reset the history");
  }
}
