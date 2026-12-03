"use client";

import { TTSForm } from "@/components/TTSForm";
import { AudioPlayer } from "@/components/AudioPlayer";
import { HistoryList } from "@/components/HistoryList";
import PasswordAuth from "@/components/PasswordAuth";
import { GQAIIcon } from "@/components/ui/gqai-icon";
import { useTTS } from "@/lib/hooks/useTTS";
import { useCallback, useEffect, useState } from "react";

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const handleSessionExpired = useCallback(() => setIsAuthenticated(false), []);
  const { isLoading, error, audio, generateSpeech } = useTTS(handleSessionExpired);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth", { signal: controller.signal })
      .then((response) => { if (!controller.signal.aborted) setIsAuthenticated(response.ok); })
      .catch(() => { if (!controller.signal.aborted) setIsAuthenticated(false); });
    return () => controller.abort();
  }, []);

  if (isAuthenticated === null) {
    return (
      <main className="gqai-container grid flex-1 place-items-center py-14">
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <GQAIIcon name="status-loading" className="size-4 motion-safe:animate-spin" />
          로그인 상태 확인 중…
        </p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <PasswordAuth onAuthenticated={() => setIsAuthenticated(true)} />;
  }

  return (
    <main className="gqai-container flex-1 space-y-8 pb-14 pt-12 md:space-y-10 md:pb-16 md:pt-16">
      <div className="space-y-3">
        <h1 className="text-[38px] leading-[1.1] font-medium tracking-[-0.03em] md:text-5xl">한국어 TTS</h1>
        <p className="text-base leading-relaxed text-muted-foreground md:text-lg">
          텍스트를 자연스러운 한국어 음성으로 변환하세요
        </p>
      </div>

      <TTSForm
        onSubmit={generateSpeech}
        onSessionExpired={handleSessionExpired}
        isLoading={isLoading}
        generationError={error}
      />

      {audio && <AudioPlayer audioUrl={audio.url} format={audio.format} />}
      <HistoryList />
    </main>
  );
}
