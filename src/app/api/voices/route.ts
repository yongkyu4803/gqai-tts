import { NextRequest, NextResponse } from "next/server";
import { hasSession } from "@/lib/auth";
import { elevenLabsFetch } from "@/lib/elevenlabs";
import type { VoiceOption } from "@/types/tts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  labels?: Record<string, string>;
  preview_url?: string | null;
  verified_languages?: { language: string }[];
}

interface ElevenLabsVoicePage {
  voices: ElevenLabsVoice[];
  has_more: boolean;
  next_page_token?: string | null;
}

export async function GET(request: NextRequest) {
  if (!hasSession(request)) {
    return NextResponse.json({ error: "로그인해 주세요." }, { status: 401 });
  }

  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ error: "ElevenLabs API 키가 설정되지 않았습니다." }, { status: 503 });
  }

  try {
    const options: VoiceOption[] = [];
    const params = new URLSearchParams({ page_size: "100" });
    const signal = AbortSignal.timeout(10_000);

    while (true) {
      const response = await elevenLabsFetch(`/v2/voices?${params}`, apiKey, { signal });

      if (!response.ok) {
        await response.body?.cancel();
        if (response.status === 401 || response.status === 403) {
          return NextResponse.json({ error: "ElevenLabs API 키에 보이스 읽기 권한이 필요합니다." }, { status: 403 });
        }

        throw new Error("Voice list request failed");
      }

      const page: ElevenLabsVoicePage = await response.json();
      for (const voice of page.voices) {
        options.push({
          value: voice.voice_id,
          label: voice.name,
          korean: voice.labels?.language === "ko" || Boolean(voice.verified_languages?.some(({ language }) => language === "ko")),
          previewUrl: voice.preview_url?.startsWith("https://") ? voice.preview_url : undefined,
        });
      }

      if (!page.has_more || !page.next_page_token || page.next_page_token === params.get("next_page_token")) break;
      params.set("next_page_token", page.next_page_token);
    }

    const voices = options.sort((left, right) => Number(right.korean) - Number(left.korean));
    return NextResponse.json({ voices }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "ElevenLabs 보이스를 불러오지 못했습니다. 잠시 후 새로고침해 주세요." }, { status: 502 });
  }
}
