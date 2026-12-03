export const TTS_MODELS = {
  eleven_v4_turbo: { label: "Eleven v4 Turbo (기본)", supportsSpeed: false },
  eleven_flash_v2_5: { label: "Eleven Flash v2.5 (빠른 생성)", supportsSpeed: true },
  eleven_v4: { label: "Eleven v4 (표현력)", supportsSpeed: false },
} as const;

export const AUDIO_FORMATS = {
  mp3: { label: "MP3", outputFormat: "mp3_44100_128", mimeType: "audio/mpeg" },
  opus: { label: "Opus", outputFormat: "opus_48000_128", mimeType: "audio/ogg" },
  wav: { label: "WAV", outputFormat: "wav_24000", mimeType: "audio/wav" },
  pcm: { label: "PCM (다운로드)", outputFormat: "pcm_24000", mimeType: "audio/pcm" },
} as const;

export const DEFAULT_MODEL = "eleven_v4_turbo";
export const DEFAULT_FORMAT = "mp3";
export const MAX_TEXT_LENGTH = 4096;
export const MIN_SPEED = 0.7;
export const MAX_SPEED = 1.2;
