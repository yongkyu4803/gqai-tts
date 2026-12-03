"use client";

import { useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GQAIIcon } from "@/components/ui/gqai-icon";
import { AUDIO_CODECS } from "@/lib/tts-options";
import type { AudioFormat } from "@/types/tts";

interface AudioPlayerProps {
  audioUrl: string;
  format: AudioFormat;
}

export function AudioPlayer({ audioUrl, format }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    audioRef.current?.play().catch(() => {});
  }, [audioUrl]);

  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = audioUrl;
    link.download = `speech.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="space-y-4 border-night bg-night p-6 text-on-night sm:p-8">
      <h2 className="flex items-center gap-2.5 text-[22px] leading-tight font-medium">
        <GQAIIcon name="status-success" className="size-5 shrink-0" />
        생성된 음성
      </h2>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {!AUDIO_CODECS[format].playable ? (
          <p className="text-sm sm:flex-1">{AUDIO_CODECS[format].label} 포맷은 다운로드용입니다.</p>
        ) : (
          <audio ref={audioRef} controls className="min-h-[54px] w-full min-w-0 [color-scheme:dark] sm:flex-1" src={audioUrl} aria-label="생성된 음성 재생">
            브라우저에서 오디오 재생을 지원하지 않습니다.
          </audio>
        )}

        <Button onClick={handleDownload} variant="outline" className="w-full shrink-0 focus-visible:outline-on-night sm:w-auto">
          <GQAIIcon name="action-download" />
          다운로드
        </Button>
      </div>
    </Card>
  );
}
