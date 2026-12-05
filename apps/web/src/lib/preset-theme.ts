"use client";

import * as React from "react";

import type { LearnerPreset } from "@/lib/rewriter-types";

const STORAGE_KEY = "langurs:preset";
const PRESETS: readonly LearnerPreset[] = ["dyslexia", "adhd", "esl", "custom"];

/** Runs before paint (inlined in <head>) so the band colour never flashes. */
export const PRESET_BOOT_SCRIPT = `try{var p=localStorage.getItem("${STORAGE_KEY}");if(p&&${JSON.stringify(PRESETS)}.indexOf(p)>-1)document.documentElement.dataset.preset=p}catch(e){}`;

export function readStoredPreset(): LearnerPreset | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value && (PRESETS as readonly string[]).includes(value)
      ? (value as LearnerPreset)
      : null;
  } catch {
    return null;
  }
}

/** The chosen preset is the cover colour: apply it to <html> and remember it. */
export function applyPreset(preset: LearnerPreset) {
  document.documentElement.dataset.preset = preset;
  try {
    window.localStorage.setItem(STORAGE_KEY, preset);
  } catch {
    // Storage can be unavailable (private mode); the colour still applies for this page.
  }
}

export function usePresetTheme(preset: LearnerPreset) {
  React.useEffect(() => {
    applyPreset(preset);
  }, [preset]);
}
