"use client";

import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { MAX_SPEED, MIN_SPEED, STABILITY_PRESETS } from "@/lib/tts-options";
import type { TTSModelOption, TTSVoiceSettings as VoiceSettings } from "@/types/tts";

interface RangeSettingProps {
  label: string;
  value?: number;
  defaultValue: number;
  min?: number;
  max?: number;
  step?: number;
  disabled: boolean;
  onChange: (value: number) => void;
}

function RangeSetting({ label, value, defaultValue, min = 0, max = 1, step = 0.05, disabled, onChange }: RangeSettingProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span>{label}</span>
        <output className="tabular-nums">{value === undefined ? "기본" : value.toFixed(2)}</output>
      </div>
      <Slider
        thumbLabel={label}
        value={[value ?? defaultValue]}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onValueChange={([next]) => onChange(next)}
      />
    </div>
  );
}

interface TTSVoiceSettingsProps {
  model: TTSModelOption;
  speed: number;
  settings: VoiceSettings;
  disabled: boolean;
  onSpeedChange: (speed: number) => void;
  onChange: (settings: VoiceSettings) => void;
}

export function TTSVoiceSettings({ model, speed, settings, disabled, onSpeedChange, onChange }: TTSVoiceSettingsProps) {
  return (
    <div className="space-y-4">
      {model.supportsSpeed && (
        <RangeSetting
          label="말하기 속도"
          value={speed}
          defaultValue={1}
          min={MIN_SPEED}
          max={MAX_SPEED}
          disabled={disabled}
          onChange={onSpeedChange}
        />
      )}

      <details className="rounded-md border border-neutral-300 px-4 py-3 dark:border-neutral-700">
        <summary className="cursor-pointer text-sm font-medium">보이스 세부 설정</summary>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          {model.stability === "preset" ? (
            <div className="space-y-2">
              <Label htmlFor="tts-stability">안정성</Label>
              <select
                id="tts-stability"
                value={settings.stability ?? ""}
                disabled={disabled}
                className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                onChange={(event) => onChange({
                  ...settings,
                  stability: event.target.value === "" ? undefined : Number(event.target.value),
                })}
              >
                <option value="">보이스 기본값</option>
                {STABILITY_PRESETS.map((preset) => <option key={preset.value} value={preset.value}>{preset.label}</option>)}
              </select>
            </div>
          ) : (
            <RangeSetting label="안정성" value={settings.stability} defaultValue={0.5} disabled={disabled}
              onChange={(stability) => onChange({ ...settings, stability })}
            />
          )}

          {model.supportsSimilarity && (
            <RangeSetting label="유사도" value={settings.similarity_boost} defaultValue={0.75} disabled={disabled}
              onChange={(similarity_boost) => onChange({ ...settings, similarity_boost })}
            />
          )}
          {model.supportsStyle && (
            <RangeSetting label="스타일 강조" value={settings.style} defaultValue={0} disabled={disabled}
              onChange={(style) => onChange({ ...settings, style })}
            />
          )}
          {model.supportsSpeakerBoost && (
            <div className="space-y-2">
              <Label htmlFor="tts-speaker-boost">화자 강조</Label>
              <select
                id="tts-speaker-boost"
                value={settings.use_speaker_boost === undefined ? "" : String(settings.use_speaker_boost)}
                disabled={disabled}
                className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                onChange={(event) => onChange({
                  ...settings,
                  use_speaker_boost: event.target.value === "" ? undefined : event.target.value === "true",
                })}
              >
                <option value="">보이스 기본값</option>
                <option value="true">켜기</option>
                <option value="false">끄기</option>
              </select>
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
          <p>변경한 값은 이번 생성에 적용됩니다.</p>
          <button type="button" className="underline underline-offset-4 disabled:opacity-50" disabled={disabled} onClick={() => onChange({})}>
            기본값으로 되돌리기
          </button>
        </div>
      </details>
    </div>
  );
}
