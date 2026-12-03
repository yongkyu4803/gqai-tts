"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_FORMAT, resolveAudioFormat } from "@/lib/tts-options";
import type { AudioFormat, TTSHistoryItem, TTSRequest } from "@/types/tts";

interface GeneratedAudio {
  url: string;
  format: AudioFormat;
}

function saveHistory(request: TTSRequest, voiceLabel: string, format: string) {
  try {
    const stored = JSON.parse(localStorage.getItem("tts-history") || "[]");
    const history = Array.isArray(stored) ? stored : [];
    const item: TTSHistoryItem = {
      id: Date.now().toString(),
      text: request.text.substring(0, 100),
      model: request.model,
      voice: request.voice,
      voiceLabel,
      format,
      speed: request.speed ?? 1,
      createdAt: new Date().toISOString(),
    };

    localStorage.setItem("tts-history", JSON.stringify([item, ...history].slice(0, 5)));
  } catch {
    // Playback and download remain available when browser storage is unavailable.
  }
}

export function useTTS(onSessionExpired: () => void) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audio, setAudio] = useState<GeneratedAudio | null>(null);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  useEffect(() => {
    if (audio) return () => URL.revokeObjectURL(audio.url);
  }, [audio]);

  const clearError = useCallback(() => setError(null), []);

  const generateSpeech = useCallback(async (request: TTSRequest, voiceLabel: string) => {
    if (activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      if (response.status === 401) {
        onSessionExpired();
        return;
      }

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError(body?.error || "음성 생성에 실패했습니다.");
        return;
      }

      const blob = await response.blob();
      if (controller.signal.aborted) return;
      if (!blob.size) {
        setError("생성된 오디오가 비어 있습니다. 다시 시도해 주세요.");
        return;
      }

      const output = resolveAudioFormat(request.format ?? DEFAULT_FORMAT);
      if (!output) {
        setError("오디오 포맷을 확인할 수 없습니다.");
        return;
      }

      setAudio({ url: URL.createObjectURL(blob), format: output.codec });
      saveHistory(request, voiceLabel, output.id);
    } catch {
      if (!controller.signal.aborted) setError("음성 생성에 실패했습니다. 다시 시도해 주세요.");
    } finally {
      activeRequest.current = null;
      if (!controller.signal.aborted) setIsLoading(false);
    }
  }, [onSessionExpired]);

  return { isLoading, error, audio, generateSpeech, clearError };
}
