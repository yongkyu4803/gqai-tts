import type { AUDIO_CODECS } from "@/lib/tts-options";

export type AudioFormat = keyof typeof AUDIO_CODECS;

export interface VoiceOption {
  value: string;
  label: string;
  korean: boolean;
  previewUrl?: string;
}

export interface TTSModelOption {
  value: string;
  label: string;
  maxCharacters: number;
  supportsSpeed: boolean;
  supportsSimilarity: boolean;
  supportsStyle: boolean;
  supportsSpeakerBoost: boolean;
  supportsAudioTags: boolean;
  stability: "continuous" | "preset";
  deprecated: boolean;
}

export interface TTSCatalog {
  models: TTSModelOption[];
  formats: string[];
}

export interface TTSVoiceSettings {
  stability?: number;
  similarity_boost?: number;
  style?: number;
  use_speaker_boost?: boolean;
}

export interface TTSRequest {
  text: string;
  model: string;
  voice: string;
  format?: string;
  speed?: number;
  voiceSettings?: TTSVoiceSettings;
}

export interface TTSHistoryItem {
  id: string;
  text: string;
  model: string;
  voice: string;
  voiceLabel?: string;
  format: string;
  speed: number;
  createdAt: string;
}
