import { loadState } from "@/lib/state";
import { jsonFail, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return jsonOk(await loadState());
  } catch (error) {
    return jsonFail(error, "Unable to load the break dashboard");
  }
}
