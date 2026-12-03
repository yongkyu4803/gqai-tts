"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TTSVoiceSettings } from "@/components/TTSVoiceSettings";
import { Loader2, Mic } from "lucide-react";
import { AUDIO_CODECS, countCharacters, DEFAULT_FORMAT, DEFAULT_MODEL, OUTPUT_FORMATS } from "@/lib/tts-options";
import type { TTSCatalog, TTSRequest, TTSVoiceSettings as VoiceSettings, VoiceOption } from "@/types/tts";

interface TTSFormProps {
  onSubmit: (data: TTSRequest, voiceLabel: string) => void;
  onSessionExpired: () => void;
  isLoading: boolean;
}

export function TTSForm({ onSubmit, onSessionExpired, isLoading }: TTSFormProps) {
  const [text, setText] = useState("");
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const [voice, setVoice] = useState("");
  const [format, setFormat] = useState<string>(DEFAULT_FORMAT);
  const [speed, setSpeed] = useState(1);
  const [settings, setSettings] = useState<VoiceSettings>({});
  const [catalog, setCatalog] = useState<TTSCatalog | null>(null);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [loadError, setLoadError] = useState("");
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

        if (!catalogResponse.ok || !voiceResponse.ok) {
          setLoadError(catalogData.error || voiceData.error || "ElevenLabs 설정을 불러오지 못했습니다.");
          return;
        }

        setCatalog(catalogData);
        setVoices(voiceData.voices);
        if (catalogData.models.length === 0) {
          setLoadError("이 ElevenLabs 계정에서 한국어 합성 모델을 찾지 못했습니다.");
        } else if (voiceData.voices.length === 0) {
          setLoadError("ElevenLabs의 My Voices에 사용할 보이스를 추가해 주세요.");
        }
      } catch {
        if (!controller.signal.aborted) setLoadError("ElevenLabs 설정을 불러오지 못했습니다. 새로고침해 주세요.");
      }
    }

    void loadOptions();
    return () => controller.abort();
  }, [onSessionExpired]);

  const models = catalog?.models ?? [];
  const formats = OUTPUT_FORMATS.filter((output) => catalog?.formats.includes(output.id));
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
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="text">텍스트 입력</Label>
            <span id="text-limit" className={`text-sm tabular-nums ${isOverLimit ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}`}>
              {charCount.toLocaleString("ko-KR")}{limit === undefined ? "자" : ` / ${limit.toLocaleString("ko-KR")}자`}
            </span>
          </div>
          <Textarea
            id="text"
            aria-describedby="text-limit"
            aria-invalid={isOverLimit}
            placeholder="여기에 한국어 텍스트를 입력하세요..."
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="min-h-[200px] resize-y"
            disabled={isLoading}
          />
          {selectedModel?.supportsAudioTags && (
            <p className="text-sm text-muted-foreground">원고 안에 [whispers], [laughs] 같은 오디오 태그를 넣을 수 있습니다.</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="model">모델</Label>
            <Select value={selectedModel?.value ?? ""} onValueChange={changeModel} disabled={isLoading || !selectedModel}>
              <SelectTrigger id="model">
                <SelectValue placeholder="모델 불러오는 중…" />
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

          <div className="space-y-2">
            <Label htmlFor="voice">보이스</Label>
            <Select value={selectedVoice?.value ?? ""} onValueChange={setVoice} disabled={isLoading || !selectedVoice}>
              <SelectTrigger id="voice">
                <SelectValue placeholder="보이스 불러오는 중…" />
              </SelectTrigger>
              <SelectContent>
                {voices.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}{option.korean ? " · 한국어" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="format">포맷 및 품질</Label>
            <Select value={selectedFormat?.id ?? ""} onValueChange={setFormat} disabled={isLoading || !selectedFormat}>
              <SelectTrigger id="format">
                <SelectValue placeholder="포맷 불러오는 중…" />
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

        {selectedVoice?.previewUrl && (
          <details className="text-sm">
            <summary className="cursor-pointer font-medium">보이스 미리 듣기</summary>
            <audio
              ref={previewRef}
              src={selectedVoice.previewUrl}
              preload="none"
              controls
              aria-label="선택한 보이스 미리 듣기"
              className="mt-2 w-full max-w-sm"
            />
          </details>
        )}

        {loadError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{loadError}</p>}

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

        <Button type="submit" className="w-full" disabled={!canSubmit} size="lg">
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
