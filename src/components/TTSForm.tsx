"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Mic } from "lucide-react";
import {
  AUDIO_FORMATS,
  DEFAULT_FORMAT,
  DEFAULT_MODEL,
  MAX_SPEED,
  MAX_TEXT_LENGTH,
  MIN_SPEED,
  TTS_MODELS,
} from "@/lib/tts-options";
import type { AudioFormat, TTSModel, TTSRequest, VoiceOption } from "@/types/tts";

interface TTSFormProps {
  onSubmit: (data: TTSRequest, voiceLabel: string) => void;
  isLoading: boolean;
}

export function TTSForm({ onSubmit, isLoading }: TTSFormProps) {
  const [text, setText] = useState("");
  const [model, setModel] = useState<TTSModel>(DEFAULT_MODEL);
  const [voice, setVoice] = useState("");
  const [format, setFormat] = useState<AudioFormat>(DEFAULT_FORMAT);
  const [speed, setSpeed] = useState(1.0);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [voiceError, setVoiceError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadVoices() {
      try {
        const response = await fetch("/api/voices", { signal: controller.signal });
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) {
          setVoiceError(data.error || "보이스를 불러오지 못했습니다.");
          return;
        }

        const options: VoiceOption[] = data.voices;
        if (options.length === 0) {
          setVoiceError("ElevenLabs의 My Voices에 사용할 보이스를 추가해 주세요.");
          return;
        }

        setVoices(options);
      } catch {
        if (!controller.signal.aborted) setVoiceError("보이스를 불러오지 못했습니다. 새로고침해 주세요.");
      }
    }

    void loadVoices();
    return () => controller.abort();
  }, []);

  const charCount = text.length;
  const isOverLimit = charCount > MAX_TEXT_LENGTH;
  const supportsSpeed = TTS_MODELS[model].supportsSpeed;
  const selectedVoice = voices.find((option) => option.value === voice) ?? voices[0];
  const canSubmit = !isLoading && Boolean(text.trim()) && !isOverLimit && Boolean(selectedVoice);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !selectedVoice) return;
    onSubmit(
      { text, model, voice: selectedVoice.value, format, speed: supportsSpeed ? speed : 1 },
      selectedVoice.label
    );
  };

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="text">텍스트 입력</Label>
            <span
              className={`text-sm ${
                isOverLimit ? "text-destructive" : "text-muted-foreground"
              }`}
            >
              {charCount} / {MAX_TEXT_LENGTH}
            </span>
          </div>
          <Textarea
            id="text"
            placeholder="여기에 한국어 텍스트를 입력하세요..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="min-h-[200px] resize-none"
            disabled={isLoading}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="model">모델</Label>
            <Select
              value={model}
              onValueChange={(value) => setModel(value as TTSModel)}
              disabled={isLoading}
            >
              <SelectTrigger id="model">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(TTS_MODELS).map(([value, option]) => (
                  <SelectItem key={value} value={value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="voice">보이스</Label>
            <Select
              value={selectedVoice?.value ?? ""}
              onValueChange={setVoice}
              disabled={isLoading || voices.length === 0}
            >
              <SelectTrigger id="voice">
                <SelectValue placeholder={voiceError ? "보이스 없음" : "불러오는 중..."} />
              </SelectTrigger>
              <SelectContent>
                {voices.map((v) => (
                  <SelectItem key={v.value} value={v.value}>
                    {v.label}{v.korean ? " · 한국어" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="format">포맷</Label>
            <Select
              value={format}
              onValueChange={(value) => setFormat(value as AudioFormat)}
              disabled={isLoading}
            >
              <SelectTrigger id="format">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(AUDIO_FORMATS).map(([value, option]) => (
                  <SelectItem key={value} value={value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {voiceError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{voiceError}</p>}

        {supportsSpeed ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="speed">속도</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSpeed(0.75)}
                  disabled={isLoading}
                  className="h-7 text-xs"
                >
                  느리게
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSpeed(1.0)}
                  disabled={isLoading}
                  className="h-7 text-xs"
                >
                  보통
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSpeed(MAX_SPEED)}
                  disabled={isLoading}
                  className="h-7 text-xs"
                >
                  빠르게
                </Button>
                <span className="text-sm font-medium min-w-[3rem] text-right">
                  {speed.toFixed(2)}x
                </span>
              </div>
            </div>
            <Slider
              id="speed"
              min={MIN_SPEED}
              max={MAX_SPEED}
              step={0.05}
              value={[speed]}
              onValueChange={(value) => setSpeed(value[0])}
              disabled={isLoading}
              className="w-full"
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">말하기 속도는 Eleven Flash v2.5에서 조절할 수 있습니다.</p>
        )}

        <Button
          type="submit"
          className="w-full"
          disabled={!canSubmit}
          size="lg"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              생성 중...
            </>
          ) : (
            <>
              <Mic className="mr-2 h-4 w-4" />
              음성 생성
            </>
          )}
        </Button>
      </form>
    </Card>
  );
}
