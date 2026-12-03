"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GQAIIcon } from "@/components/ui/gqai-icon";
import { AUDIO_CODECS, resolveAudioFormat } from "@/lib/tts-options";
import type { TTSHistoryItem } from "@/types/tts";

function formatLabel(value: string) {
  const output = resolveAudioFormat(value);
  if (!output || !value.includes("_")) return value.toUpperCase();
  return `${AUDIO_CODECS[output.codec].label} · ${output.label}`;
}

export function HistoryList() {
  const [history, setHistory] = useState<TTSHistoryItem[]>([]);

  useEffect(() => {
    const loadHistory = () => {
      try {
        const stored = JSON.parse(localStorage.getItem("tts-history") || "[]");
        setHistory(Array.isArray(stored) ? stored : []);
      } catch {
        setHistory([]);
      }
    };

    loadHistory();

    // Listen for storage changes
    window.addEventListener("storage", loadHistory);

    // Refresh every second to catch updates
    const interval = setInterval(loadHistory, 1000);

    return () => {
      window.removeEventListener("storage", loadHistory);
      clearInterval(interval);
    };
  }, []);

  if (history.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="tts-history-title" className="space-y-4">
      <h2 id="tts-history-title" className="flex items-center gap-2.5 text-[22px] leading-tight font-medium">
        <GQAIIcon name="content-archive" className="size-7 shrink-0" />
        최근 생성 이력
      </h2>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {history.map((item) => (
          <li key={item.id} className="min-w-0">
            <Card className="flex h-full flex-col gap-3 p-6">
              <p className="flex-1 text-sm leading-relaxed">
                {item.text}
                {item.text.length >= 100 && "..."}
              </p>

              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="text-xs">
                  {item.model}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {item.voiceLabel ?? item.voice}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {formatLabel(item.format)}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {item.speed}x 속도
                </Badge>
              </div>

              <time dateTime={item.createdAt} className="font-mono text-xs text-muted-foreground">
                {new Date(item.createdAt).toLocaleString("ko-KR", {
                  year: "numeric",
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
