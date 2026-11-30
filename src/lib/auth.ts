import { createHmac, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";

import { ADMIN_PASSWORD, ADMIN_USERNAME } from "@/lib/config";

const COOKIE_NAME = "breakdesk_admin";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const SECRET = process.env.ADMIN_SESSION_SECRET ?? "breakdesk-local-secret";

function b64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function sign(payload: string): string {
  return b64url(createHmac("sha256", SECRET).update(payload).digest());
}

export function createSessionToken(): string {
  const payload = b64url(
    JSON.stringify({ user: ADMIN_USERNAME, exp: Date.now() + SESSION_TTL_MS }),
  );
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;

  const expected = sign(payload);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64").toString("utf8")) as {
      exp?: number;
      user?: string;
    };
    return data.user === ADMIN_USERNAME && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export function checkCredentials(username: string, password: string): boolean {
  const u = Buffer.from(username.trim());
  const p = Buffer.from(password);
  const eu = Buffer.from(ADMIN_USERNAME);
  const ep = Buffer.from(ADMIN_PASSWORD);
  return u.length === eu.length && p.length === ep.length &&
    timingSafeEqual(u, eu) && timingSafeEqual(p, ep);
}

export async function isAdminRequest(): Promise<boolean> {
  try {
    const store = await cookies();
    return verifySessionToken(store.get(COOKIE_NAME)?.value);
  } catch {
    return false;
  }
}

export const ADMIN_COOKIE = COOKIE_NAME;
