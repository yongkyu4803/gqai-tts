import { NextRequest, NextResponse } from "next/server";
import { elevenLabsFetch } from "@/lib/elevenlabs";
import {
  AUDIO_FORMATS,
  DEFAULT_FORMAT,
  DEFAULT_MODEL,
  MAX_SPEED,
  MAX_TEXT_LENGTH,
  MIN_SPEED,
  TTS_MODELS,
} from "@/lib/tts-options";
import type { TTSRequest } from "@/types/tts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: NextRequest) {
  const body: Partial<TTSRequest> | null = await request.json().catch(() => null);
  const { text, voice, model = DEFAULT_MODEL, format = DEFAULT_FORMAT, speed = 1 } = body ?? {};

  if (typeof text !== "string" || !text.trim()) {
    return errorResponse("텍스트를 입력해 주세요.", 400);
  }

  if (text.length > MAX_TEXT_LENGTH) {
    return errorResponse(`텍스트는 최대 ${MAX_TEXT_LENGTH}자까지 입력할 수 있습니다.`, 400);
  }

  if (typeof model !== "string" || !Object.hasOwn(TTS_MODELS, model)) {
    return errorResponse("지원되는 모델을 선택해 주세요.", 400);
  }

  if (typeof voice !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(voice)) {
    return errorResponse("유효한 ElevenLabs 보이스를 선택해 주세요.", 400);
  }

  if (typeof format !== "string" || !Object.hasOwn(AUDIO_FORMATS, format)) {
    return errorResponse("지원되는 오디오 포맷을 선택해 주세요.", 400);
  }

  if (!Number.isFinite(speed) || speed < MIN_SPEED || speed > MAX_SPEED) {
    return errorResponse(`속도는 ${MIN_SPEED}에서 ${MAX_SPEED} 사이여야 합니다.`, 400);
  }

  const { supportsSpeed } = TTS_MODELS[model];
  if (!supportsSpeed && speed !== 1) {
    return errorResponse("말하기 속도는 Eleven Flash v2.5에서 조절할 수 있습니다.", 400);
  }

  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse("ElevenLabs API 키가 설정되지 않았습니다.", 503);
  }

  const { outputFormat, mimeType } = AUDIO_FORMATS[format];
  const timeout = AbortSignal.timeout(60_000);

  try {
    const response = await elevenLabsFetch(
      `/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=${outputFormat}`,
      apiKey,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: mimeType },
        body: JSON.stringify({
          text,
          model_id: model,
          language_code: "ko",
          ...(supportsSpeed ? { voice_settings: { speed } } : {}),
        }),
        signal: AbortSignal.any([request.signal, timeout]),
      }
    );

    if (!response.ok) {
      await response.body?.cancel();

      switch (response.status) {
        case 401:
        case 403:
          return errorResponse("ElevenLabs API 키와 보이스 사용 권한을 확인해 주세요.", 403);
        case 402:
          return errorResponse("ElevenLabs 플랜과 잔여 크레딧을 확인해 주세요.", 402);
        case 400:
        case 404:
        case 422:
          return errorResponse("ElevenLabs에서 사용할 수 있는 보이스와 오디오 포맷을 확인해 주세요.", 400);
        case 429:
          return errorResponse("ElevenLabs 요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.", 429);
        default:
          console.error("ElevenLabs speech error", response.status);
          return errorResponse("ElevenLabs 음성 생성에 실패했습니다. 잠시 후 다시 시도해 주세요.", 502);
      }
    }

    if (!response.body) {
      return errorResponse("ElevenLabs에서 오디오를 반환하지 않았습니다.", 502);
    }

    return new NextResponse(response.body, {
      headers: { "Content-Type": mimeType, "Cache-Control": "no-store" },
    });
  } catch {
    if (timeout.aborted) {
      return errorResponse("음성 생성 시간이 초과됐습니다. 텍스트를 줄여 다시 시도해 주세요.", 504);
    }

    return errorResponse("ElevenLabs에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.", 502);
  }
}
