import type {
  LearnerPreset,
  ProcessedPassage,
  ReadingLevel,
  SourceType,
  TargetLanguage,
} from "@LangURS/api/schemas/rewrite";

export type {
  GlossaryEntry,
  LearnerPreset,
  ProcessedPassage,
  Readability,
  ReadingLevel,
  Section,
  SourceType,
  TargetLanguage,
  Verification,
} from "@LangURS/api/schemas/rewrite";

export type ReaderFont = "sans" | "atkinson" | "lexend" | "dyslexia_wide";
export type ReaderTint = "paper" | "mint" | "crisp" | "night";

export interface AccessibilitySettings {
  font: ReaderFont;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  tint: ReaderTint;
  showOriginal: boolean;
  highlightKeyTerms: boolean;
}

export interface PresetOption {
  id: LearnerPreset;
  label: string;
  tagline: string;
  details: string;
}

export const PRESET_OPTIONS: readonly PresetOption[] = [
  {
    id: "dyslexia",
    label: "Dyslexia-Friendly",
    tagline: "Short sentences, open spacing, calm warm tint",
    details:
      "Designed with dyslexia needs in mind: wider spacing, clear letterforms, and steady chunking.",
  },
  {
    id: "adhd",
    label: "ADHD Focus",
    tagline: "Bite-sized blocks, key-idea anchors, quick self-checks",
    details:
      "Designed with ADHD needs in mind: one key idea upfront, numbered micro-sections, and check questions.",
  },
  {
    id: "esl",
    label: "ESL + Glossary",
    tagline: "Plain everyday phrasing with preserved key terms",
    details:
      "Designed for second-language learners: simpler grammar paired with a bilingual key-term glossary.",
  },
  {
    id: "custom",
    label: "Custom Balanced",
    tagline: "Clean structured rewrite with full manual controls",
    details:
      "Balanced clarity rewrite where you tune font, spacing, audio speed, and layout manually.",
  },
];

export interface LevelOption {
  id: ReadingLevel;
  label: string;
  gradeHint: string;
}

export const LEVEL_OPTIONS: readonly LevelOption[] = [
  { id: "simple", label: "Simple", gradeHint: "About age 8" },
  { id: "middle", label: "Middle school", gradeHint: "Grades 6–8" },
  { id: "near_original", label: "Near original", gradeHint: "Grade 10+" },
];

export interface LanguageOption {
  id: TargetLanguage;
  label: string;
  nativeLabel: string;
  speechLang: string;
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { id: "en", label: "English", nativeLabel: "English", speechLang: "en-US" },
  { id: "es", label: "Spanish", nativeLabel: "Español", speechLang: "es-ES" },
  { id: "zh", label: "Chinese (Simplified)", nativeLabel: "中文", speechLang: "zh-CN" },
  { id: "fr", label: "French", nativeLabel: "Français", speechLang: "fr-FR" },
];

export const DEFAULT_SETTINGS_BY_PRESET: Record<LearnerPreset, AccessibilitySettings> = {
  dyslexia: {
    font: "atkinson",
    fontSize: 20,
    lineHeight: 2.0,
    letterSpacing: 0.04,
    tint: "paper",
    showOriginal: false,
    highlightKeyTerms: true,
  },
  adhd: {
    font: "lexend",
    fontSize: 18,
    lineHeight: 1.75,
    letterSpacing: 0.01,
    tint: "crisp",
    showOriginal: false,
    highlightKeyTerms: true,
  },
  esl: {
    font: "atkinson",
    fontSize: 18,
    lineHeight: 1.8,
    letterSpacing: 0.015,
    tint: "mint",
    showOriginal: true,
    highlightKeyTerms: true,
  },
  custom: {
    font: "sans",
    fontSize: 18,
    lineHeight: 1.75,
    letterSpacing: 0,
    tint: "crisp",
    showOriginal: false,
    highlightKeyTerms: true,
  },
};

export interface ReaderThemeMeta {
  id: ReaderTint;
  label: string;
  surfaceClass: string;
  cardClass: string;
  mutedClass: string;
}

export const READER_THEMES: Record<ReaderTint, ReaderThemeMeta> = {
  paper: {
    id: "paper",
    label: "Warm Paper",
    surfaceClass: "bg-[#faf5e8] text-[#1f1c16] border-[#e4dac2]",
    cardClass: "bg-[#fffdf6] text-[#1f1c16] border-[#e4dac2]",
    mutedClass: "text-[#5c5343]",
  },
  mint: {
    id: "mint",
    label: "Soft Mint",
    surfaceClass: "bg-[#eef6f1] text-[#14231c] border-[#cde1d5]",
    cardClass: "bg-[#f8fcfa] text-[#14231c] border-[#cde1d5]",
    mutedClass: "text-[#425c4f]",
  },
  crisp: {
    id: "crisp",
    label: "Crisp Light",
    surfaceClass: "bg-card text-card-foreground border-border",
    cardClass: "bg-background text-foreground border-border",
    mutedClass: "text-muted-foreground",
  },
  night: {
    id: "night",
    label: "Night Slate",
    surfaceClass: "bg-[#141923] text-[#eef2f8] border-[#283142]",
    cardClass: "bg-[#1b2230] text-[#eef2f8] border-[#2e384b]",
    mutedClass: "text-[#a4b0c6]",
  },
};

export const FONT_CLASS_MAP: Record<ReaderFont, string> = {
  sans: "font-sans",
  atkinson: "font-[family-name:var(--font-atkinson)]",
  lexend: "font-[family-name:var(--font-lexend)]",
  dyslexia_wide: "font-[family-name:var(--font-atkinson)] tracking-wide",
};

export type AiProviderChoice = "auto" | "openai" | "gemini";

export interface AiByokSettings {
  provider: AiProviderChoice;
  apiKey: string;
  model: string;
}

const BYOK_STORAGE_KEY = "langurs.byok.v1";
const SESSION_STORAGE_KEY = "langurs.session.v1";

export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "anonymous";
  try {
    const existing = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const created =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return "anonymous";
  }
}

export function loadByokSettings(): AiByokSettings {
  if (typeof window === "undefined") {
    return { provider: "auto", apiKey: "", model: "" };
  }
  try {
    const raw = window.localStorage.getItem(BYOK_STORAGE_KEY);
    if (!raw) return { provider: "auto", apiKey: "", model: "" };
    const parsed = JSON.parse(raw) as Partial<AiByokSettings>;
    const provider: AiProviderChoice =
      parsed.provider === "openai" || parsed.provider === "gemini" ? parsed.provider : "auto";
    return {
      provider,
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      model: typeof parsed.model === "string" ? parsed.model : "",
    };
  } catch {
    return { provider: "auto", apiKey: "", model: "" };
  }
}

export function saveByokSettings(settings: AiByokSettings): void {
  if (typeof window === "undefined") return;
  try {
    if (!settings.apiKey.trim()) {
      window.localStorage.removeItem(BYOK_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(BYOK_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

export function buildByokHeaders(): Record<string, string> {
  const cfg = loadByokSettings();
  const key = cfg.apiKey.trim();
  if (!key) return {};
  const headers: Record<string, string> = {
    "x-ai-api-key": key,
  };
  // "auto" resolves from the key prefix; the server would otherwise assume OpenAI.
  headers["x-ai-provider"] =
    cfg.provider !== "auto" ? cfg.provider : key.startsWith("AIza") ? "gemini" : "openai";
  if (cfg.model.trim()) {
    headers["x-ai-model"] = cfg.model.trim();
  }
  return headers;
}

export interface SamplePassage {
  id: string;
  title: string;
  text: string;
}

export interface HistorySummary {
  id: string;
  title: string;
  sourceType: SourceType;
  preset: LearnerPreset;
  level: ReadingLevel;
  language: TargetLanguage;
  mode: "ai" | "demo-fallback";
  gradeBefore: number;
  gradeAfter: number;
  verificationStatus: ProcessedPassage["verification"]["status"];
  createdAt: string;
}
