import { NextRequest, NextResponse } from "next/server";
import { hasSession } from "@/lib/auth";
import { listKoreanSpeechModels, listOutputFormats } from "@/lib/elevenlabs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!hasSession(request)) {
    return NextResponse.json({ error: "로그인해 주세요." }, { status: 401 });
  }

  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ error: "ElevenLabs API 키가 설정되지 않았습니다." }, { status: 503 });
  }

  try {
    const [models, formats] = await Promise.all([listKoreanSpeechModels(apiKey), listOutputFormats(apiKey)]);
    return NextResponse.json({ models, formats }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "ElevenLabs 모델을 불러오지 못했습니다." }, { status: 502 });
  }
}
