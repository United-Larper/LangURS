import type { LearnerPreset } from "@/lib/rewriter-types";

/** Band colours per preset; mirrors the :root[data-preset] tokens in packages/ui globals.css. */
export const PRESET_BANDS: Record<LearnerPreset, { band: string; ink: string; label: string }> = {
  dyslexia: { band: "#17625d", ink: "#ffffff", label: "Dyslexia" },
  adhd: { band: "#e0581f", ink: "#161616", label: "ADHD" },
  esl: { band: "#2b4ba8", ink: "#ffffff", label: "ESL" },
  custom: { band: "#45474a", ink: "#ffffff", label: "Custom" },
};
