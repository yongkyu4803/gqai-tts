export const DEFAULT_MODEL = "eleven_v4_turbo";
export const DEFAULT_FORMAT = "mp3_44100_128";
export const MIN_SPEED = 0.7;
export const MAX_SPEED = 1.2;

export const STABILITY_PRESETS = [
  { value: 0, label: "표현력" },
  { value: 0.5, label: "자연스러움" },
  { value: 1, label: "일관성" },
];

export const AUDIO_CODECS = {
  mp3: { label: "MP3", mimeType: "audio/mpeg", playable: true },
  opus: { label: "Opus", mimeType: "audio/ogg", playable: true },
  wav: { label: "WAV", mimeType: "audio/wav", playable: true },
  pcm: { label: "PCM", mimeType: "application/octet-stream", playable: false },
  ulaw: { label: "μ-law", mimeType: "application/octet-stream", playable: false },
  alaw: { label: "A-law", mimeType: "application/octet-stream", playable: false },
} as const;

type AudioCodec = keyof typeof AUDIO_CODECS;

interface OutputVariant {
  id: string;
  codec: AudioCodec;
  label: string;
  minTier?: number;
}

function variant(codec: AudioCodec, rate: number, bitrate?: number, minTier?: number): OutputVariant {
  const suffix = bitrate ? `_${bitrate}` : "";
  const bitrateLabel = bitrate ? ` · ${bitrate} kbps` : "";
  return {
    id: `${codec}_${rate}${suffix}`,
    codec,
    label: `${rate / 1000} kHz${bitrateLabel}`,
    minTier,
  };
}

const sampleRates = [8000, 16000, 22050, 24000, 32000, 44100, 48000];

export const OUTPUT_FORMATS = [
  variant("mp3", 22050, 32),
  variant("mp3", 24000, 48),
  ...[32, 64, 96, 128, 192].map((bitrate) =>
    variant("mp3", 44100, bitrate, bitrate === 192 ? 1 : undefined)
  ),
  ...sampleRates.map((rate) => variant("wav", rate, undefined, rate === 44100 ? 2 : undefined)),
  ...[32, 64, 96, 128, 192].map((bitrate) => variant("opus", 48000, bitrate)),
  ...sampleRates.map((rate) => variant("pcm", rate, undefined, rate === 44100 ? 2 : undefined)),
  variant("ulaw", 8000),
  variant("alaw", 8000),
];

const legacyFormats: Record<string, string> = {
  mp3: DEFAULT_FORMAT, opus: "opus_48000_128", wav: "wav_24000", pcm: "pcm_24000",
};

export function resolveAudioFormat(value: string) {
  const id = Object.hasOwn(legacyFormats, value) ? legacyFormats[value] : value;
  return OUTPUT_FORMATS.find((format) => format.id === id);
}

export function countCharacters(text: string) {
  return Array.from(text).length;
}
