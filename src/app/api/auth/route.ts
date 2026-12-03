import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, hasSession, passwordMatches, SESSION_COOKIE, SESSION_SECONDS } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return new NextResponse(null, {
    status: hasSession(request) ? 204 : 401,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const password = process.env.APP_PASSWORD;

  if (!password) {
    return NextResponse.json({ error: "서버에 APP_PASSWORD가 설정되지 않았습니다." }, { status: 503 });
  }

  if (!passwordMatches(body?.password, password)) {
    return NextResponse.json({ error: "비밀번호가 올바르지 않습니다." }, { status: 401 });
  }

  const response = NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(SESSION_COOKIE, createSessionToken(password), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return response;
}
