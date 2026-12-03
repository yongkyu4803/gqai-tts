"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GQAIIcon } from "@/components/ui/gqai-icon";
import { InlineError } from "@/components/ui/inline-error";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TTSVoiceSettings } from "@/components/TTSVoiceSettings";
import { AUDIO_CODECS, countCharacters, DEFAULT_FORMAT, DEFAULT_MODEL, OUTPUT_FORMATS } from "@/lib/tts-options";
import type { TTSCatalog, TTSRequest, TTSVoiceSettings as VoiceSettings, VoiceOption } from "@/types/tts";

interface TTSFormProps {
  onSubmit: (data: TTSRequest, voiceLabel: string) => void;
  onSessionExpired: () => void;
  isLoading: boolean;
  generationError: string | null;
}

export function TTSForm({ onSubmit, onSessionExpired, isLoading, generationError }: TTSFormProps) {
  const [text, setText] = useState("");
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const [voice, setVoice] = useState("");
  const [format, setFormat] = useState<string>(DEFAULT_FORMAT);
  const [speed, setSpeed] = useState(1);
  const [settings, setSettings] = useState<VoiceSettings>({});
  const [catalog, setCatalog] = useState<TTSCatalog | null>(null);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const previewRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOptions() {
      try {
        const request = { signal: controller.signal };
        const [catalogResponse, voiceResponse] = await Promise.all([
          fetch("/api/tts/options", request),
          fetch("/api/voices", request),
        ]);

        if (controller.signal.aborted) return;
        if (catalogResponse.status === 401 || voiceResponse.status === 401) {
          onSessionExpired();
          return;
        }

        const [catalogData, voiceData] = await Promise.all([catalogResponse.json(), voiceResponse.json()]);
        if (controller.signal.aborted) return;

        if (catalogResponse.ok) setCatalog(catalogData);
        if (voiceResponse.ok) setVoices(voiceData.voices);

        if (!catalogResponse.ok || !voiceResponse.ok) {
          setLoadError(catalogData.error || voiceData.error || "ElevenLabs 설정을 불러오지 못했습니다.");
          return;
        }

        if (catalogData.models.length === 0) {
          setLoadError("이 ElevenLabs 계정에서 한국어 합성 모델을 찾지 못했습니다.");
        } else if (voiceData.voices.length === 0) {
          setLoadError("ElevenLabs의 My Voices에 사용할 보이스를 추가해 주세요.");
        } else {
          setLoadError("");
        }
      } catch {
        if (!controller.signal.aborted) setLoadError("ElevenLabs 설정을 불러오지 못했습니다.");
      } finally {
        if (!controller.signal.aborted) setIsRetrying(false);
      }
    }

    void loadOptions();
    return () => controller.abort();
  }, [loadAttempt, onSessionExpired]);

  const models = catalog?.models ?? [];
  const formats = OUTPUT_FORMATS.filter((output) => catalog?.formats.includes(output.id));
  const voiceGroups = [
    { label: "한국어 보이스", options: voices.filter((option) => option.korean) },
    { label: "기타 보이스", options: voices.filter((option) => !option.korean) },
  ].filter((group) => group.options.length > 0);
  const selectedModel = models.find((option) => option.value === model) ?? models[0];
  const selectedVoice = voices.find((option) => option.value === voice) ?? voices[0];
  const selectedFormat = formats.find((output) => output.id === format) ?? formats[0];
  const charCount = countCharacters(text);
  const limit = selectedModel?.maxCharacters;
  const isOverLimit = limit !== undefined && charCount > limit;
  const canSubmit = !isLoading && Boolean(text.trim()) && !isOverLimit && selectedModel && selectedVoice && selectedFormat;

  const changeModel = (value: string) => {
    if (!value || value === selectedModel?.value) return;
    setModel(value);
    setSpeed(1);
    setSettings({});
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit || !selectedModel || !selectedVoice || !selectedFormat) return;
    previewRef.current?.pause();
    onSubmit({
      text,
      model: selectedModel.value,
      voice: selectedVoice.value,
      format: selectedFormat.id,
      speed: selectedModel.supportsSpeed ? speed : undefined,
      voiceSettings: settings,
    }, selectedVoice.label);
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-5 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
      <Card className="flex flex-col gap-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Label htmlFor="text" className="text-[22px] leading-tight tracking-tight">텍스트 입력</Label>
          <span id="text-limit" className="rounded-sm bg-muted px-2 py-1 font-mono text-xs tabular-nums text-muted-foreground">
            {charCount.toLocaleString("ko-KR")}{limit === undefined ? "자" : ` / ${limit.toLocaleString("ko-KR")}자`}
          </span>
        </div>
        <Textarea
          id="text"
          aria-describedby={isOverLimit ? "text-limit text-error" : "text-limit"}
          aria-invalid={isOverLimit}
          placeholder="여기에 한국어 텍스트를 입력하세요..."
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="min-h-56 resize-y p-4 lg:min-h-80 lg:grow"
          disabled={isLoading}
        />
        {isOverLimit && <InlineError id="text-error">글자 수 한도를 초과했습니다. 원고를 줄이거나 모델을 바꿔 주세요.</InlineError>}
        {selectedModel?.supportsAudioTags && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            원고 안에 <code className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">[whispers]</code>,{" "}
            <code className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">[laughs]</code> 같은 오디오 태그를 넣을 수 있습니다.
          </p>
        )}
      </Card>

      <Card className="space-y-5 p-6 sm:p-8">
        <h2 className="text-[22px] leading-tight font-medium tracking-tight">음성 설정</h2>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          <div className="min-w-0 space-y-2">
            <Label htmlFor="model">모델</Label>
            <Select value={selectedModel?.value ?? ""} onValueChange={changeModel} disabled={isLoading || !selectedModel}>
              <SelectTrigger id="model">
                <SelectValue placeholder={loadError && !isRetrying ? "모델 없음" : "모델 불러오는 중…"} />
              </SelectTrigger>
              <SelectContent>
                {models.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}{option.deprecated ? " · 이전 모델" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-0 space-y-2">
            <Label htmlFor="voice">보이스</Label>
            <Select
              value={selectedVoice?.value ?? ""}
              onValueChange={(value) => { if (value) setVoice(value); }}
              disabled={isLoading || !selectedVoice}
            >
              <SelectTrigger id="voice">
                <SelectValue placeholder={loadError && !isRetrying ? "보이스 없음" : "보이스 불러오는 중…"} />
              </SelectTrigger>
              <SelectContent>
                {voiceGroups.map((group, index) => (
                  <SelectGroup key={group.label}>
                    {index > 0 && <SelectSeparator />}
                    <SelectLabel>{group.label}</SelectLabel>
                    {group.options.map((option) => (
                      <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-0 space-y-2">
            <Label htmlFor="format">포맷 및 품질</Label>
            <Select
              value={selectedFormat?.id ?? ""}
              onValueChange={(value) => { if (value) setFormat(value); }}
              disabled={isLoading || !selectedFormat}
            >
              <SelectTrigger id="format">
                <SelectValue placeholder={loadError && !isRetrying ? "포맷 없음" : "포맷 불러오는 중…"} />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(AUDIO_CODECS).map(([codec, config]) => {
                  const options = formats.filter((output) => output.codec === codec);
                  if (!options.length) return null;

                  return (
                    <SelectGroup key={codec}>
                      <SelectLabel>{config.label}{config.playable ? "" : " · 다운로드"}</SelectLabel>
                      {options.map((output) => (
                        <SelectItem key={output.id} value={output.id}>{config.label} · {output.label}</SelectItem>
                      ))}
                    </SelectGroup>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
        </div>

        {(selectedVoice?.previewUrl || selectedModel) && (
          <div className="space-y-2">
            {selectedVoice?.previewUrl && (
              <details className="rounded-panel border border-border">
                <summary className="gqai-disclosure">보이스 미리 듣기</summary>
                <audio
                  ref={previewRef}
                  src={selectedVoice.previewUrl}
                  preload="none"
                  controls
                  aria-label="선택한 보이스 미리 듣기"
                  className="block w-full p-2"
                />
              </details>
            )}
            {selectedModel && (
              <TTSVoiceSettings
                model={selectedModel}
                speed={speed}
                settings={settings}
                disabled={isLoading}
                onSpeedChange={setSpeed}
                onChange={setSettings}
              />
            )}
          </div>
        )}

        {loadError && (
          <div className="space-y-2">
            <InlineError>{loadError}</InlineError>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-busy={isRetrying}
              disabled={isRetrying || isLoading}
              onClick={() => {
                setIsRetrying(true);
                setLoadAttempt((attempt) => attempt + 1);
              }}
            >
              <GQAIIcon name={isRetrying ? "status-loading" : "action-retry"} className={isRetrying ? "motion-safe:animate-spin" : undefined} />
              {isRetrying ? "불러오는 중…" : "다시 불러오기"}
            </Button>
          </div>
        )}

        {generationError && <InlineError>{generationError}</InlineError>}
        <Button type="submit" className="w-full" disabled={!canSubmit} size="lg" aria-busy={isLoading}>
          {isLoading && <GQAIIcon name="status-loading" className="motion-safe:animate-spin" />}
          {isLoading ? "생성 중…" : "음성 생성"}
        </Button>
      </Card>
    </form>
  );
}
