# PROJECT BRIEF: Accessible Textbook Rewriter (working title)

> Handoff document for humans and AI agents. Hackathon: SLAY HACKS (Devpost). Deadline: Dec 7, 2026, 5:00 PM EST (= Dec 8, 6:00 AM UTC+8).

## 1. One-line pitch
A web tool that turns a textbook page (text, PDF, or photo) into a version matched to the learner's reading level, language, and learning needs (dyslexia, ADHD, ESL), with audio and a built-in check that the meaning was preserved.

## 2. Target users
- ESL students reading textbooks in a second language
- Students with dyslexia
- Students with ADHD
(Do NOT make medical or clinical claims. Say "designed with these needs in mind.")

## 3. Problem
Textbook language is dense. Students can ask a general AI to simplify it, but they must write the prompt each time, get inconsistent formatting, cannot easily verify that facts were kept, and get plain text with no accessibility support.

## 4. What this tool does better than a plain AI chat
| Area | Plain AI chat | This tool |
|---|---|---|
| Setup | User writes a prompt every time | One-click presets (Dyslexia, ADHD, ESL) with tested prompts |
| Output format | Plain text | Accessibility formatting: readable font, wide spacing, short chunks, key-idea line per chunk |
| Input | Copy/paste only | Paste text, upload PDF, or photo (OCR) |
| Trust | Facts may be dropped or changed, invisible to the user | "Show original" toggle plus a meaning-preserved check (questions answered from original vs. rewrite) |
| Measurability | None | Readability score before/after |
| Audio | Not built in | Text-to-speech with word highlighting |
| Language | Translation mixed into rewrite | Key-term glossary in English + home language |
| Consistency | Varies by prompt | Same level and structure on every section |

Honest note: the core idea (simplify text with AI) is not new. Differentiation is workflow, trust, accessibility, and evidence, not a smarter model.

## 5. Judging rubric (100 pts) and how we address it
- Innovation and Creativity (30): learner-specific presets, home-language glossary, meaning-preserved check, narrow niche.
- Technical Execution and Complexity (30): OCR/PDF input, multi-step pipeline (extract -> chunk -> rewrite -> verify -> TTS), readability scoring.
- Design and UX (20): accessibility controls (font, spacing, speed, level, language), simple 3-screen flow.
- Presentation and Impact (20): deployed public link, 2-min demo, test results on real passages, feedback from real users, honest limits.

## 6. MVP scope (must-have)
1. Input: paste text or upload one-page PDF/image.
2. Reading level selector: 3 levels (Simple ~age 8, Middle school, Near-original).
3. Language: English + 2-3 others the team can verify.
4. Learner presets: Dyslexia (short sentences, spacing, readable font); ADHD (chunks, one-line key idea, a check-yourself question).
5. Audio: text-to-speech of the output (browser speech synthesis is acceptable), word highlight if time.
6. "Show original" toggle / side-by-side view.
7. Quality check: readability score before/after; meaning-preserved check (generate 3 questions from original, answer from rewrite, show pass/fail).

## 7. Nice-to-have (only if MVP is done)
Home-language glossary beside text; quiz generation; saved history; theme options.

## 8. Out of scope
Accounts/login, mobile app, full-book processing, real-time classroom features, clinical claims.

## 9. Suggested pipeline (for the build agent)
1. Extract text (direct, PDF parser, or OCR).
2. Split into sections (~100-200 words each).
3. For each section: rewrite per level + preset + language using a fixed prompt template.
4. Verify: generate 3 factual questions from the original section; answer using only the rewrite; compare to original answers; flag mismatches.
5. Compute readability (e.g., Flesch-Kincaid) for original and rewrite.
6. Render with accessibility styling; offer TTS and original toggle.

Prompt rules for the rewrite step: keep all facts, numbers, and key terms; do not add new facts; keep key terms and explain them in simple words; short sentences; return structured JSON (chunks, key_idea, glossary, check_question).

## 10. Evidence to collect (strengthens Innovation + Impact scores)
- Test on 3-5 real textbook passages (science, history, math); record readability and meaning-check results.
- Get feedback from 2-3 real users (dyslexia, ADHD, or ESL needs); save short quotes.
- Document known limitations (possible simplification errors, translation quality).

## 11. Timeline
- Dec 3-4: prompt pipeline + basic end-to-end UI
- Dec 5: OCR/PDF input, audio, learner presets
- Dec 6: quality check, testing, design polish, deploy public link
- Dec 7: 2-min demo video, Devpost write-up, submit early

## 12. Devpost submission checklist
- Project overview; problem and solution; AI implementation details
- Working demo/prototype link; screenshots; source code
- Short demo video (recommended)
- Also eligible for Best Beginner Hack if applicable

## 13. Demo script (2 min)
1. Show a hard textbook paragraph.
2. Upload it; pick the Dyslexia preset, then the ADHD preset.
3. Show readability scores and the meaning-preserved result.
4. Play audio with highlighting; show the glossary in the home language.
5. State the limits and the user feedback.

## 14. Open items for the team (fill in)
- Tool name: ____
- Languages supported: ____
- Tech stack: ____
- Team roles: ____
