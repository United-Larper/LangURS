"use client";

import { Pause, Play, Square } from "lucide-react";
import type { UseTtsReturn } from "@/hooks/use-tts";
import { type AccessibilitySettings, type ReaderFont, type ReaderTint } from "@/lib/rewriter-types";

const FONT_ITEMS: { label: string; value: ReaderFont }[] = [
  { label: "Atkinson", value: "atkinson" },
  { label: "Lexend", value: "lexend" },
  { label: "Wide spacing", value: "dyslexia_wide" },
  { label: "Standard", value: "sans" },
];
const TINT_ITEMS: { label: string; value: ReaderTint }[] = [
  { label: "Warm Paper", value: "paper" },
  { label: "Soft Mint", value: "mint" },
  { label: "Crisp Light", value: "crisp" },
  { label: "Night Slate", value: "night" },
];
const SPEED_ITEMS = [
  { label: "Speed 0.75x", value: "0.75" },
  { label: "Speed 0.9x", value: "0.9" },
  { label: "Speed 1x", value: "1" },
  { label: "Speed 1.2x", value: "1.2" },
  { label: "Speed 1.4x", value: "1.4" },
];
interface ReaderToolbarProps {
  settings: AccessibilitySettings;
  onChange: (next: AccessibilitySettings) => void;
  onResetPreset: () => void;
  tts: UseTtsReturn;
}
const cell = "flex min-w-0 flex-col items-start gap-2 border-ink px-3 py-3";
const borders = [
  "",
  "border-l-2",
  "border-t-2 md:border-t-0 md:border-l-2",
  "border-t-2 border-l-2 md:border-l-0 lg:border-t-0 lg:border-l-2",
  "border-t-2 md:border-l-2 lg:border-t-0",
  "border-t-2 border-l-2 lg:border-t-0",
];
const label = "font-display text-sm font-semibold tracking-[0.14em] uppercase";
const select = "min-h-11 max-w-full border-2 border-ink bg-stock px-2 text-base text-ink";
const button =
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap border-2 border-ink px-3 text-base font-semibold";

export function ReaderToolbar({ settings, onChange, onResetPreset, tts }: ReaderToolbarProps) {
  return (
    <div className="border-y-2 border-ink bg-stock text-ink lg:sticky lg:top-0 lg:z-20">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-[minmax(9rem,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,0.9fr)_minmax(10.5rem,1fr)_minmax(15rem,1.7fr)]">
        <div className={`${cell} ${borders[0]}`}>
          <label htmlFor="reader-font" className={label}>
            Font
          </label>
          <select
            id="reader-font"
            className={`${select} w-full`}
            value={settings.font}
            onChange={(event) => onChange({ ...settings, font: event.target.value as ReaderFont })}
          >
            {FONT_ITEMS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div className={`${cell} ${borders[1]}`}>
          <label htmlFor="reader-size" className={label}>
            Size <span className="tracking-normal">{Math.max(16, settings.fontSize)}px</span>
          </label>
          <input
            id="reader-size"
            type="range"
            className="h-11 w-28 accent-ink"
            min={16}
            max={26}
            step={1}
            value={Math.max(16, settings.fontSize)}
            onChange={(event) => onChange({ ...settings, fontSize: Number(event.target.value) })}
          />
        </div>
        <div className={`${cell} ${borders[2]}`}>
          <label htmlFor="reader-spacing" className={label}>
            Spacing <span className="tracking-normal">{settings.lineHeight.toFixed(1)}</span>
          </label>
          <input
            id="reader-spacing"
            type="range"
            className="h-11 w-28 accent-ink"
            min={1.4}
            max={2.4}
            step={0.1}
            value={settings.lineHeight}
            onChange={(event) => onChange({ ...settings, lineHeight: Number(event.target.value) })}
          />
        </div>
        <div className={`${cell} ${borders[3]}`}>
          <label htmlFor="reader-tint" className={label}>
            Tint
          </label>
          <select
            id="reader-tint"
            className={select}
            value={settings.tint}
            onChange={(event) => onChange({ ...settings, tint: event.target.value as ReaderTint })}
          >
            {TINT_ITEMS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div className={`${cell} ${borders[4]}`}>
          <span className={label}>Original</span>
          <button
            type="button"
            aria-pressed={settings.showOriginal}
            className={`${button} ${settings.showOriginal ? "bg-highlight text-[#161616]" : "bg-stock text-ink"}`}
            onClick={() => onChange({ ...settings, showOriginal: !settings.showOriginal })}
          >
            Show original
          </button>
          <button
            type="button"
            onClick={onResetPreset}
            className="min-h-11 text-base underline underline-offset-4"
          >
            Reset to preset
          </button>
        </div>
        <div className={`${cell} ${borders[5]}`}>
          <span className={label}>Audio</span>
          {!tts.isSupported ? (
            <span className="text-base">Speech synthesis is unavailable in this browser.</span>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {!tts.isPlaying ? (
                  <button
                    type="button"
                    className={`${button} bg-ink text-stock`}
                    onClick={tts.playAll}
                  >
                    <Play aria-hidden="true" className="size-4" />
                    Play passage
                  </button>
                ) : tts.isPaused ? (
                  <button
                    type="button"
                    className={`${button} bg-ink text-stock`}
                    onClick={tts.resume}
                  >
                    <Play aria-hidden="true" className="size-4" />
                    Resume
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`${button} bg-highlight text-[#161616]`}
                    onClick={tts.pause}
                  >
                    <Pause aria-hidden="true" className="size-4" />
                    Pause
                  </button>
                )}
                {tts.isPlaying && (
                  <button
                    type="button"
                    className={`${button} bg-stock text-ink`}
                    onClick={tts.stop}
                  >
                    <Square aria-hidden="true" className="size-4" />
                    Stop
                  </button>
                )}
                <label htmlFor="tts-speed" className="sr-only">
                  Speed
                </label>
                <select
                  id="tts-speed"
                  className={select}
                  value={String(tts.rate)}
                  onChange={(event) => tts.setRate(Number(event.target.value))}
                >
                  {SPEED_ITEMS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              {tts.voices.length > 0 && (
                <>
                  <label htmlFor="tts-voice" className={label}>
                    Voice
                  </label>
                  <select
                    id="tts-voice"
                    className={`${select} w-full`}
                    value={tts.selectedVoiceUri || tts.voices[0]?.voiceURI || ""}
                    onChange={(event) => tts.setSelectedVoiceUri(event.target.value)}
                  >
                    {tts.voices.slice(0, 25).map((voice) => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </select>
                </>
              )}
              {tts.activeWord && (
                <span className="text-base">
                  Section {tts.activeWord.sectionIndex + 1} · Chunk {tts.activeWord.chunkIndex + 1}
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
