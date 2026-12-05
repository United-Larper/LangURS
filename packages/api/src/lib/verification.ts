import { z } from "zod";
import { generate, parseJson, type AiConfig } from "./provider";
import type { Verification } from "../schemas/rewrite";

const questionsSchema = z.object({
  questions: z
    .array(z.object({ question: z.string().min(1), answer: z.string().min(1) }))
    .length(3),
});
const answersSchema = z.object({ answers: z.array(z.string()).length(3) });
const comparisonSchema = z.object({
  status: z.enum(["pass", "partial", "fail"]),
  reason: z.string(),
});
export const skippedVerification = (): Verification => ({
  passedCount: 0,
  totalCount: 0,
  status: "skipped",
  items: [],
});
export async function verify(
  original: string,
  rewrite: string,
  config: AiConfig,
  originalItems?: Verification["items"],
  deadline?: AbortSignal,
): Promise<Verification> {
  const questions =
    originalItems?.map((item) => ({ question: item.question, answer: item.originalAnswer })) ??
    questionsSchema.parse(
      parseJson(
        await generate(
          config,
          `Generate exactly three factual questions and their answers using only this source. Return JSON {"questions":[{"question":"...","answer":"..."}]}. Source: ${JSON.stringify(original)}`,
          questionsSchema,
          deadline,
        ),
      ),
    ).questions;
  const answers = answersSchema.parse(
    parseJson(
      await generate(
        config,
        `Answer each question using only the passage. If the answer is absent say "not stated". Return JSON {"answers":["...","...","..."]}. Questions: ${JSON.stringify(questions.map((q) => q.question))}. Passage: ${JSON.stringify(rewrite)}`,
        answersSchema,
        deadline,
      ),
    ),
  ).answers;
  const comparisons = await Promise.all(
    questions.map(async (question, index) =>
      comparisonSchema.parse(
        parseJson(
          await generate(
            config,
            `Judge only this one expected answer against this one actual answer. Paraphrases expressing the same fact pass; incomplete facts are partial; incorrect or missing facts fail. Return JSON {"status":"pass|partial|fail","reason":"..."}. Question: ${JSON.stringify(question.question)}. Expected: ${JSON.stringify(question.answer)}. Actual: ${JSON.stringify(answers[index])}`,
            comparisonSchema,
            deadline,
          ),
        ),
      ),
    ),
  );
  const items = questions.map((q, i) => ({
    question: q.question,
    originalAnswer: q.answer,
    rewriteAnswer: answers[i]!,
    ...comparisons[i]!,
  }));
  const passedCount = items.filter((item) => item.status === "pass").length;
  return {
    items,
    passedCount,
    totalCount: items.length,
    status:
      passedCount === items.length
        ? "pass"
        : items.some((item) => item.status !== "fail")
          ? "partial"
          : "fail",
  };
}
