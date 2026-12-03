import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const SESSION_COOKIE = "tts-session";
export const SESSION_SECONDS = 12 * 60 * 60;

function sign(expiresAt: string, password: string) {
  return createHmac("sha256", password).update(`tts-session:${expiresAt}`).digest("base64url");
}

export function passwordMatches(input: unknown, password: string) {
  if (typeof input !== "string") return false;
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(input), hash(password));
}

export function createSessionToken(password: string) {
  const expiresAt = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  return `${expiresAt}.${sign(expiresAt, password)}`;
}

export function hasSession(request: NextRequest) {
  const password = process.env.APP_PASSWORD;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!password || !token || !/^\d{10,12}\.[a-zA-Z0-9_-]{43}$/.test(token)) return false;

  const [expiresAt, signature] = token.split(".");
  if (Number(expiresAt) <= Math.floor(Date.now() / 1000)) return false;

  return timingSafeEqual(Buffer.from(signature), Buffer.from(sign(expiresAt, password)));
}
