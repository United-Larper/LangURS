# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Students reading textbooks that are too dense for them: learners with dyslexia, learners with ADHD, and ESL learners reading in a second language. They arrive with one page of a textbook (pasted text, a PDF, or a photo) and need to understand it now, usually alone, often on a laptop or phone. Secondary audience: SLAY HACKS hackathon judges evaluating the project from a public demo link.

## Product Purpose

LangURS ("Language, yours") rewrites one textbook page into a version matched to the learner's reading level, support language, and learning needs, then proves the meaning was kept. Success: a learner understands the page without writing a prompt, and can trust the rewrite because the evidence is on screen.

## Positioning

Not a smarter model; a better workflow around one. One-click learner presets with tested prompts, accessibility formatting instead of plain text, readability scores before and after, a meaning-preserved check (questions answered from the original vs. the rewrite), a home-language glossary, and read-aloud with word highlighting. A plain AI chat offers none of these by default.

## Operating Context

Three-step flow: Input (paste, PDF, photo OCR, or a built-in sample passage) -> Processing (extract, split into sections, rewrite, verify, score) -> Accessible Reader (key idea per section, short chunks, check-yourself questions, show-original side by side, reader controls, glossary, audio). Saved passages are listed at /history. A live AI rewrite takes about 20-45 seconds; without a server AI key the app falls back to a demo mode that does not simplify.

## Capabilities and Constraints

- Presets: dyslexia, adhd, esl, custom. Levels: simple (~age 8), middle school, near-original. Support languages: en, es, zh, fr.
- Stack: Next.js app (apps/web), Hono + tRPC API on Cloudflare Workers with D1, Workers AI or bring-your-own OpenAI/Gemini key.
- No accounts or login. No full-book processing. One page at a time.
- Readability scoring is an English-only heuristic.

## Brand Commitments

- Name: LangURS, read as "Language, yours"; the URS is emphasized.
- Mark: a grey langur face with a curled tail (apps/web/src/components/langur-logo.tsx, apps/web/src/app/icon.svg).
- Never make medical or clinical claims. Say "designed with dyslexia, ADHD, and ESL needs in mind."
- Be honest about limits (simplification errors, translation quality).

## Evidence on Hand

- Built-in sample passages: Biology, World History, Algebra, Physics (packages/api/src/lib/samples.ts).
- A live local run: a photosynthesis paragraph, dyslexia preset, simple level, Spanish glossary, passed the meaning check 3/3.
- No user quotes, testimonials, test-result tables, or usage numbers exist yet. Do not invent any.

## Product Principles

1. Show, don't claim: every promise on screen should be visible as real output (scores, checks, chunks).
2. Zero prompt-writing: the learner picks a preset, not words.
3. Trust is a feature: the original is always one click away, and verification results are plain.
4. Calm by default: nothing competes with the text the learner is trying to read.
5. One page, one task: never make the learner manage a workspace.

## Accessibility & Inclusion

Target WCAG 2.2 AA. Designed with dyslexia, ADHD, and ESL needs in mind: readable type options (Atkinson Hyperlegible, Lexend), adjustable size and spacing, short chunks, audio. Motion must be slow, pausable, and fully still under prefers-reduced-motion. Full keyboard access, visible focus, plain language in all UI copy.
