import { DEFAULT_MODEL, OUTPUT_FORMATS } from "@/lib/tts-options";
import type { TTSModelOption } from "@/types/tts";

const ELEVENLABS_API_URL = "https://api.elevenlabs.io";
const speedModels = new Set(["eleven_flash_v2_5", "eleven_turbo_v2_5", "eleven_multilingual_v2"]);
const audioTagModels = new Set(["eleven_v4", "eleven_v4_turbo", "eleven_v3", "eleven_v3_conversational"]);
const deprecatedModels = new Set(["eleven_turbo_v2", "eleven_turbo_v2_5"]);

interface ElevenLabsModel {
  model_id: string;
  name?: string;
  can_do_text_to_speech?: boolean;
  can_use_style?: boolean;
  can_use_speaker_boost?: boolean;
  requires_alpha_access?: boolean;
  maximum_text_length_per_request?: number;
  languages?: { language_id: string }[];
}

export function elevenLabsFetch(path: string, apiKey: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  headers.set("xi-api-key", apiKey);

  return fetch(ELEVENLABS_API_URL + path, {
    ...options,
    headers,
    cache: "no-store",
    redirect: "error",
  });
}

export async function listKoreanSpeechModels(apiKey: string): Promise<TTSModelOption[]> {
  const response = await elevenLabsFetch("/v1/models", apiKey, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error("ElevenLabs models could not be loaded");
  }

  const models: ElevenLabsModel[] = await response.json();
  const options: TTSModelOption[] = [];

  for (const model of models) {
    const id = model.model_id;
    const limit = model.maximum_text_length_per_request ?? 0;
    if (
      !model.can_do_text_to_speech || model.requires_alpha_access ||
      !model.languages?.some((language) => language.language_id === "ko") ||
      !Number.isSafeInteger(limit) || limit < 1
    ) continue;

    options.push({
      value: id,
      label: model.name || id,
      maxCharacters: limit,
      supportsSpeed: speedModels.has(id),
      supportsSimilarity: id !== "eleven_v3",
      supportsStyle: model.can_use_style === true,
      supportsSpeakerBoost: model.can_use_speaker_boost === true,
      supportsAudioTags: audioTagModels.has(id),
      stability: id === "eleven_v3" ? "preset" : "continuous",
      deprecated: deprecatedModels.has(id),
    });
  }

  return options.sort((a, b) =>
    Number(b.value === DEFAULT_MODEL) - Number(a.value === DEFAULT_MODEL) ||
    Number(a.deprecated) - Number(b.deprecated)
  );
}

export async function listOutputFormats(apiKey: string): Promise<string[]> {
  let tier = "";
  try {
    const response = await elevenLabsFetch("/v1/user/subscription", apiKey, { signal: AbortSignal.timeout(4_000) });
    if (response.ok) {
      const subscription: { tier?: string } = await response.json();
      tier = subscription.tier ?? "";
    } else {
      await response.body?.cancel();
    }
  } catch {
    // Base formats remain usable with keys that cannot read subscription details.
  }

  const tierLevel = ["pro", "scale", "business", "enterprise"].includes(tier)
    ? 2
    : Number(tier === "creator");

  return OUTPUT_FORMATS.filter((format) => (format.minTier ?? 0) <= tierLevel).map((format) => format.id);
}
