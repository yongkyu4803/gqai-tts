import type { AUDIO_FORMATS, TTS_MODELS } from "@/lib/tts-options";

export type TTSModel = keyof typeof TTS_MODELS;
export type AudioFormat = keyof typeof AUDIO_FORMATS;

export interface VoiceOption {
  value: string;
  label: string;
  korean: boolean;
}

export interface TTSRequest {
  text: string;
  model: TTSModel;
  voice: string;
  format?: AudioFormat;
  speed?: number;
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
