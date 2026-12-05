import { z } from "zod";
import { chunkText } from "./chunker";
import { AiTimeoutError, generate, parseJson, type AiConfig } from "./provider";
import { readability } from "./readability";
import { skippedVerification, verify } from "./verification";
import {
  glossaryEntrySchema,
  type ProcessInput,
  type ProcessedPassage,
  type Section,
  type Verification,
} from "../schemas/rewrite";

const rewriteSchema = z.object({
  keyIdea: z.string(),
  chunks: z.array(z.string()).min(1),
  checkQuestion: z.object({ question: z.string(), answer: z.string() }),
  glossary: z.array(glossaryEntrySchema),
});
function fallbackSection(originalSection: string, index: number): Section {
  const sentences = originalSection
    .match(/[^.!?]+[.!?]*/g)
    ?.map((s) => s.trim())
    .filter(Boolean) ?? [originalSection];
  const chunks = sentences;
  const keyIdea = sentences[0] ?? originalSection;
  return {
    index,
    originalSection,
    keyIdea,
    chunks,
    checkQuestion: { question: "What does this section say?", answer: keyIdea },
  };
}
function fallbackReason(error: unknown): string {
  if (error instanceof AiTimeoutError) return "AI provider timed out";
  if (error instanceof SyntaxError) return "invalid JSON from model";
  if (error instanceof z.ZodError) return "invalid response from model";
  if (error instanceof Error) {
    const status = /^AI provider returned (\d{3})$/.exec(error.message);
    if (status) return `AI provider returned ${status[1]}`;
    if (error.message === "Missing AI API key" || error.message === "Workers AI is not configured")
      return error.message;
  }
  return "AI provider unavailable";
}
const languageNames = {
  en: "English",
  es: "Spanish",
  zh: "Simplified Chinese",
  fr: "French",
} as const;

async function rewriteSection(
  originalSection: string,
  index: number,
  input: ProcessInput,
  config: AiConfig,
  deadline: AbortSignal,
  repair?: { current: Section; missed: Verification["items"] },
) {
  const prompt = `For dyslexia use short sentences and clear wording; for ADHD give concise chunks and a focused question; for ESL use plain English and explain vocabulary; for custom use clear neutral prose. For simple use vocabulary suitable for about age eight; for middle use middle-school vocabulary; for near_original preserve technical detail and make modest edits. For each glossary entry, keep term in English exactly as in the source. ${input.language === "en" ? "Set homeTerm equal to term and set homeExplanation to an empty string." : `Set homeTerm to the term translated into ${languageNames[input.language]}, and homeExplanation to a simple explanation written in ${languageNames[input.language]}.`} Rewrite this textbook passage for preset ${input.preset}, reading level ${input.level}, support language ${languageNames[input.language]}. Write plain text without markdown. Make the check question specific to this section and distinct from questions for other sections. Simplify wording, not content. Every fact-bearing sentence in the source must be represented. Key terms including named processes, laws, properties, proper nouns, and numbers must appear verbatim in the rewrite and be explained simply. Preserve all facts. Add no facts. Return JSON {"keyIdea":"...","chunks":["..."],"checkQuestion":{"question":"...","answer":"..."},"glossary":[{"term":"...","simpleEnglish":"...","homeTerm":"...","homeExplanation":"..."}]}. Source: ${JSON.stringify(originalSection)}. ${repair ? `Revise the current rewrite to restore any missed facts that belong to this source section. Use simple language, keep all original facts and do not add facts from other sections. Current rewrite: ${JSON.stringify(repair.current.chunks)}. Missed facts (question and original answer): ${JSON.stringify(repair.missed.map((item) => ({ question: item.question, originalAnswer: item.originalAnswer })))}` : ""}`;
  try {
    const raw = parseJson(await generate(config, prompt, rewriteSchema, deadline));
    if (raw && typeof raw === "object" && "chunks" in raw && Array.isArray(raw.chunks)) {
      raw.chunks = raw.chunks.map((chunk: unknown) =>
        Array.isArray(chunk) && chunk.every((item) => typeof item === "string")
          ? chunk.join(" ")
          : chunk,
      );
    }
    const result = rewriteSchema.parse(raw);
    result.chunks = result.chunks.map((chunk) => {
      const text = chunk.replace(/^\s*(?:>\s*|[-*]\s+)/, "").trim();
      return text && !/[.!?…。！？]["”’')]*$/.test(text) ? `${text}.` : text;
    });
    return {
      section: {
        index,
        originalSection,
        keyIdea: result.keyIdea,
        chunks: result.chunks,
        checkQuestion: result.checkQuestion,
      },
      glossary: result.glossary,
      reason: undefined,
    };
  } catch (error) {
    return {
      section: fallbackSection(originalSection, index),
      glossary: [],
      reason: fallbackReason(error),
    };
  }
}
export async function processPassage(
  input: ProcessInput,
  config?: AiConfig,
  signal?: AbortSignal,
): Promise<ProcessedPassage> {
  const start = Date.now();
  const budget = AbortSignal.timeout(45000);
  const deadline = signal ? AbortSignal.any([budget, signal]) : budget;
  const originals = chunkText(input.text);
  const results: Awaited<ReturnType<typeof rewriteSection>>[] = [];
  for (let index = 0; index < originals.length; index += 3) {
    const batch = originals.slice(index, index + 3);
    results.push(
      ...(await Promise.all(
        batch.map((section, offset) =>
          config
            ? rewriteSection(section, index + offset, input, config, deadline)
            : {
                section: fallbackSection(section, index + offset),
                glossary: [],
                reason: "no AI configured",
              },
        ),
      )),
    );
  }
  let chosenResults = results;
  let sections = results.map((result) => result.section);
  const failures = results.filter((result) => result.reason);
  const aiCount = results.length - failures.length;
  const mode = failures.length ? "demo-fallback" : "ai";
  const warnings = failures.map(
    (result) => `Section ${result.section.index + 1}: ${result.reason}`,
  );
  let rewrittenText = sections.flatMap((section) => section.chunks).join(" ");
  let verification = skippedVerification();
  if (config && aiCount > 0 && input.includeVerification !== false) {
    try {
      verification = await verify(input.text, rewrittenText, config, undefined, deadline);
    } catch (error) {
      warnings.push(
        error instanceof AiTimeoutError
          ? "Meaning check timed out"
          : "Meaning verification could not be completed.",
      );
    }
  }
  if (
    config &&
    input.includeVerification !== false &&
    aiCount === 0 &&
    failures.some((item) => item.reason === "AI provider timed out")
  )
    warnings.push("Meaning check timed out");
  const needsRepair = verification.items.some((item) => item.status !== "pass");
  if (config && needsRepair && (deadline.aborted || Date.now() - start >= 25000))
    warnings.push("Self-correction skipped to keep response time reasonable");
  if (config && needsRepair && !deadline.aborted && Date.now() - start < 25000) {
    const initial = {
      passedCount: verification.passedCount,
      totalCount: verification.totalCount,
      status: verification.status,
    };
    const missed = verification.items.filter((item) => item.status !== "pass");
    const repaired: typeof results = [];
    for (let index = 0; index < results.length; index += 3) {
      repaired.push(
        ...(await Promise.all(
          results
            .slice(index, index + 3)
            .map((result) =>
              result.reason
                ? result
                : rewriteSection(
                    result.section.originalSection,
                    result.section.index,
                    input,
                    config,
                    deadline,
                    { current: result.section, missed },
                  ),
            ),
        )),
      );
    }
    if (repaired.every((result, index) => !result.reason || results[index]?.reason)) {
      try {
        const revisedText = repaired.flatMap((result) => result.section.chunks).join(" ");
        const revisedVerification = await verify(
          input.text,
          revisedText,
          config,
          verification.items,
          deadline,
        );
        if (revisedVerification.passedCount > verification.passedCount) {
          chosenResults = repaired;
          sections = repaired.map((result) => result.section);
          rewrittenText = revisedText;
          verification = revisedVerification;
        }
      } catch (error) {
        warnings.push(
          error instanceof AiTimeoutError
            ? "Meaning check timed out"
            : "The revised passage could not be verified; the original rewrite was retained.",
        );
      }
    } else {
      warnings.push(
        deadline.aborted || repaired.some((result) => result.reason === "AI provider timed out")
          ? "Self-correction skipped to keep response time reasonable"
          : "The revised passage could not be completed; the original rewrite was retained.",
      );
    }
    verification = { ...verification, initial };
  }
  const seenQuestions = new Set<string>();
  sections = sections.map((section) => {
    const normalized = section.checkQuestion.question
      .toLocaleLowerCase()
      .replace(/[^\p{L}\p{N}]/gu, "");
    if (!normalized || seenQuestions.has(normalized))
      return { ...section, checkQuestion: { question: "", answer: "" } };
    seenQuestions.add(normalized);
    return section;
  });
  return {
    id: crypto.randomUUID(),
    mode,
    provider: aiCount ? config!.provider : "local",
    originalText: input.text,
    title: input.title,
    preset: input.preset,
    level: input.level,
    language: input.language,
    sourceType: input.sourceType,
    fallbackReason: failures[0]?.reason,
    warnings: warnings.length ? warnings : undefined,
    readability: { before: readability(input.text), after: readability(rewrittenText) },
    sections,
    glossary: mode === "ai" ? chosenResults.flatMap((result) => result.glossary) : [],
    verification,
    createdAt: new Date().toISOString(),
  };
}
