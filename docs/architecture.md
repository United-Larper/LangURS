# LangURS Architecture & Agent Task Split

> Working title: **LangURS** — Accessible Textbook Rewriter (SLAY HACKS).
> Design constraint: Do NOT make medical or clinical claims. Always frame as "designed with dyslexia, ADHD, and ESL needs in mind."

## 1. End-to-End Flow (3-Screen Flow)

1. **Input Studio (`/`)**:
   - Paste textbook text, upload a 1-page PDF (`pdfjs-dist` client extraction, renders scanned page to image if empty), or upload a textbook photo (Vision LLM OCR on server if key configured, else client `tesseract.js` fallback).
   - 1-click sample textbook passages (Biology, World History, Algebra, Physics) for immediate testing/demo.
   - Select **Preset** (`dyslexia` | `adhd` | `esl` | `custom`), **Reading Level** (`simple` | `middle` | `near_original`), and **Glossary/Support Language** (`en` | `es` | `zh` | `fr`).
   - Optional BYOK AI settings popover (browser-only `x-ai-provider`, `x-ai-api-key`, `x-ai-model` headers) when no server key is set; works out-of-the-box in **Local Simplifier Preview** mode even without an API key.
2. **Processing Stepper**:
   - Shows progress across: Extract text -> Split into ~100-200 word sections -> Rewrite per preset & level -> Verify meaning preservation -> Compute readability before/after.
3. **Accessible Reader & Verification View**:
   - **Evidence Bar**: Readability Before vs After (Flesch-Kincaid Grade Level, Flesch Reading Ease, avg sentence length, word count) + Meaning-Preserved Verification badge (`X/3` questions passed, expandable inspector showing each question, original-derived answer, rewrite-derived answer, status, and reason).
   - **Accessibility Toolbar** (instant client styling): Font (`Sans` | `Atkinson Hyperlegible` | `Lexend` | `OpenDyslexic-style wide`), font size, line height, letter spacing, surface tint (`Paper` | `Mint` | `Crisp` | `Night`), **Show Original** toggle (Focused vs Side-by-Side), and **Audio TTS** (Play/Pause/Stop, speed `0.75x`-`1.5x`, voice picker, real-time word highlighting).
   - **Section Cards**: Key Idea callout, short chunks with clickable/highlightable words, inline "Check Yourself" question with revealable answer, and optional chunk-level original reference.
   - **Home-Language Glossary Panel**: Key academic terms kept from the original, simple English definition, and target language term + explanation.
   - **History & Evidence Feedback**: Recent saved passages from D1 (`/history` or drawer) + lightweight user feedback capture for hackathon evidence.

## 2. File Ownership Split (No Simultaneous Edits!)

- **Codex (`t1p`) owns**:
  - `packages/db/src/schema/*`, `packages/db/src/relations.ts`, `packages/db/src/migrations/*`
  - `packages/api/src/schemas/*` (shared Zod contracts)
  - `packages/api/src/lib/*` (readability, chunker, samples, AI provider adapter, rewrite + verification pipeline)
  - `packages/api/src/routers/*` (`rewrite.ts`, `index.ts`)
  - `apps/server/src/*`, `apps/server/.env.schema`, `packages/infra/alchemy.run.ts`
  - Backend unit/integration tests (`packages/api/src/**/*.test.ts`)
- **Agy (`t1n`) owns**:
  - `packages/ui/src/components/*` (adding shadcn `base-lyra` primitives)
  - `apps/web/src/*` (Input studio, PDF/OCR client extractors, Processing stepper, Accessible Reader, TTS word-highlight engine, Glossary panel, Verification inspector, History/Feedback UI)
  - Frontend / E2E verification and `bun run check-types` / `bun run check` coordination.

## 3. Shared API Contract (`packages/api/src/schemas/rewrite.ts`)

- **Enums**:
  - `LearnerPreset`: `"dyslexia" | "adhd" | "esl" | "custom"`
  - `ReadingLevel`: `"simple" | "middle" | "near_original"`
  - `TargetLanguage`: `"en" | "es" | "zh" | "fr"`
  - `SourceType`: `"text" | "pdf" | "image"`
- **tRPC Procedures (`appRouter.rewrite.*`)**:
  - `capabilities` (query): `{ hasServerAi: boolean, provider: string, supportedLanguages: ..., presets: ..., levels: ... }`
  - `samples` (query): list of built-in textbook sample passages
  - `process` (mutation): `{ title?, sourceType, text, preset, level, language, includeVerification?: boolean }` -> returns `ProcessedPassage` (with `id`, `mode: "ai" | "demo-fallback"`, `provider`, `originalText`, `readability: { before, after }`, `sections: Array<{ index, originalSection, keyIdea, chunks: string[], checkQuestion: { question, answer } }>`, `glossary: Array<{ term, simpleEnglish, homeTerm, homeExplanation }>`, `verification: { passedCount, totalCount, status: "pass" | "partial" | "fail" | "skipped", items: Array<{ question, originalAnswer, rewriteAnswer, status: "pass" | "partial" | "fail", reason }> }`, `createdAt`)
  - `extractImageText` (mutation): `{ imageDataUrl, mimeType }` -> `{ ok: boolean, text: string, requiresClientOcr: boolean, provider: string }`
  - `listHistory` (query): recent saved passages summary
  - `getById` (query): `{ id: string }` -> full `ProcessedPassage`
  - `submitFeedback` (mutation): `{ passageId?, preset, userGroup, quote, helpfulRating }` -> saves qualitative evidence in D1
