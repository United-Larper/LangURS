import type { LearnerPreset } from "@/lib/rewriter-types";

const KEY = "langurs:handoff";

export type StudioHandoff = { title: string; text: string; preset: LearnerPreset };

/** The Index stores a pasted page here before navigating to /studio?run=1. */
export function giveStudioHandoff(handoff: StudioHandoff) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(handoff));
    return true;
  } catch {
    return false;
  }
}

export function takeStudioHandoff(): StudioHandoff | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(KEY);
    const parsed = JSON.parse(raw) as Partial<StudioHandoff>;
    return typeof parsed.text === "string" && parsed.text.trim()
      ? { title: parsed.title ?? "", text: parsed.text, preset: parsed.preset ?? "dyslexia" }
      : null;
  } catch {
    return null;
  }
}
