import { ADMIN_COOKIE, checkCredentials, createSessionToken } from "@/lib/auth";
import { ApiError, jsonFail, jsonOk, readJson } from "@/lib/http";
import { loadState } from "@/lib/state";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await readJson<{ username?: string; password?: string }>(req);
    const username = body.username ?? "";
    const password = body.password ?? "";

    if (!username || !password) {
      throw new ApiError(400, "MISSING_CREDENTIALS", "Enter both username and password.");
    }
    if (!checkCredentials(username, password)) {
      throw new ApiError(401, "BAD_CREDENTIALS", "Incorrect username or password.");
    }

    const res = jsonOk({ state: await loadState() });
    res.cookies.set(ADMIN_COOKIE, createSessionToken(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch (error) {
    return jsonFail(error, "Unable to sign in");
  }
}
