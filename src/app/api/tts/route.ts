import { NextRequest, NextResponse } from "next/server";
import { hasSession } from "@/lib/auth";
import { elevenLabsFetch, listKoreanSpeechModels } from "@/lib/elevenlabs";
import {
  AUDIO_CODECS,
  countCharacters,
  DEFAULT_FORMAT,
  DEFAULT_MODEL,
  MAX_SPEED,
  MIN_SPEED,
  resolveAudioFormat,
  STABILITY_PRESETS,
} from "@/lib/tts-options";
import type { TTSModelOption, TTSRequest } from "@/types/tts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

function voiceSettingsError(settings: TTSRequest["voiceSettings"], model: TTSModelOption) {
  if (settings === undefined) return null;
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) return "음성 설정 형식을 확인해 주세요.";

  const { stability, similarity_boost, style, use_speaker_boost } = settings;
  for (const value of [stability, similarity_boost, style]) {
    if (value !== undefined && (!Number.isFinite(value) || value < 0 || value > 1)) {
      return "안정성, 유사도, 스타일 값은 0부터 1까지 입력할 수 있습니다.";
    }
  }

  if (
    stability !== undefined && model.stability === "preset" &&
    !STABILITY_PRESETS.some((preset) => preset.value === stability)
  ) return "이 모델의 안정성은 표현력, 자연스러움, 일관성 중에서 선택해 주세요.";

  if (
    (similarity_boost !== undefined && !model.supportsSimilarity) ||
    (style !== undefined && !model.supportsStyle) ||
    (use_speaker_boost !== undefined && (!model.supportsSpeakerBoost || typeof use_speaker_boost !== "boolean"))
  ) return "선택한 모델에서 지원하는 음성 설정을 사용해 주세요.";

  return null;
}

export async function POST(request: NextRequest) {
  if (!hasSession(request)) return errorResponse("로그인 후 다시 시도해 주세요.", 401);

  const body: Partial<TTSRequest> | null = await request.json().catch(() => null);
  const { text, voice, model = DEFAULT_MODEL, format = DEFAULT_FORMAT, speed = 1, voiceSettings } = body ?? {};

  if (typeof text !== "string" || !text.trim()) {
    return errorResponse("텍스트를 입력해 주세요.", 400);
  }

  if (typeof voice !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(voice)) {
    return errorResponse("유효한 ElevenLabs 보이스를 선택해 주세요.", 400);
  }

  const output = typeof format === "string" ? resolveAudioFormat(format) : undefined;
  if (!output) {
    return errorResponse("지원되는 오디오 포맷을 선택해 주세요.", 400);
  }

  if (!Number.isFinite(speed) || speed < MIN_SPEED || speed > MAX_SPEED) {
    return errorResponse(`속도는 ${MIN_SPEED}에서 ${MAX_SPEED} 사이여야 합니다.`, 400);
  }

  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse("ElevenLabs API 키가 설정되지 않았습니다.", 503);
  }

  const timeout = AbortSignal.timeout(285_000);

  try {
    const models = await listKoreanSpeechModels(apiKey);
    const selected = models.find((option) => option.value === model);
    if (!selected) return errorResponse("한국어 합성을 지원하는 모델을 선택해 주세요.", 400);

    if (countCharacters(text) > selected.maxCharacters) {
      return errorResponse(`${selected.label}의 요청 한도는 ${selected.maxCharacters.toLocaleString("ko-KR")}자입니다.`, 400);
    }

    if (!selected.supportsSpeed && speed !== 1) {
      return errorResponse("선택한 모델에서는 말하기 속도를 조절할 수 없습니다.", 400);
    }

    const settingsError = voiceSettingsError(voiceSettings, selected);
    if (settingsError) return errorResponse(settingsError, 400);

    const settings = {
      stability: voiceSettings?.stability,
      similarity_boost: voiceSettings?.similarity_boost,
      style: voiceSettings?.style,
      use_speaker_boost: voiceSettings?.use_speaker_boost,
      speed: selected.supportsSpeed ? speed : undefined,
    };
    const mimeType = AUDIO_CODECS[output.codec].mimeType;

    const response = await elevenLabsFetch(
      `/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=${output.id}`,
      apiKey,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: mimeType },
        body: JSON.stringify({
          text,
          model_id: model,
          language_code: model === "eleven_multilingual_v2" ? undefined : "ko",
          voice_settings: Object.values(settings).some((value) => value !== undefined) ? settings : undefined,
        }),
        signal: AbortSignal.any([request.signal, timeout]),
      }
    );

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      const code = body?.detail?.status ?? body?.detail?.type;
      if (code === "output_format_not_allowed") {
        return errorResponse("현재 ElevenLabs 플랜에서는 선택한 오디오 품질을 사용할 수 없습니다.", 403);
      }
      if (code === "quota_exceeded") {
        return errorResponse("ElevenLabs의 잔여 크레딧을 확인해 주세요.", 402);
      }

      switch (response.status) {
        case 401:
        case 403:
          return errorResponse("ElevenLabs API 키와 보이스 사용 권한을 확인해 주세요.", 403);
        case 402:
          return errorResponse("ElevenLabs 플랜과 잔여 크레딧을 확인해 주세요.", 402);
        case 400:
        case 404:
        case 422:
          return errorResponse("ElevenLabs에서 사용할 수 있는 보이스, 포맷, 음성 설정을 확인해 주세요.", 400);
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
      return errorResponse("음성 생성 시간이 초과됐습니다. 원고를 나눠 다시 시도해 주세요.", 504);
    }

    return errorResponse("ElevenLabs에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.", 502);
  }
}
