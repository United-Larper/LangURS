import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "@LangURS/db";
import { feedback, passages } from "@LangURS/db/schema/index";
import { publicProcedure, router } from "../index";
import { processPassage } from "../lib/pipeline";
import { extractImageText } from "../lib/provider";
import { samples } from "../lib/samples";
import {
  extractImageTextInputSchema,
  feedbackInputSchema,
  getByIdInputSchema,
  processInputSchema,
  processedPassageSchema,
} from "../schemas/rewrite";

export const rewriteRouter = router({
  capabilities: publicProcedure.query(({ ctx }) => ({
    hasServerAi: !!ctx.hasServerAi,
    provider: ctx.ai?.provider ?? "local",
    supportedLanguages: ["en", "es", "zh", "fr"] as const,
    presets: ["dyslexia", "adhd", "esl", "custom"] as const,
    levels: ["simple", "middle", "near_original"] as const,
  })),
  samples: publicProcedure.query(() => samples),
  process: publicProcedure.input(processInputSchema).mutation(async ({ input, ctx }) => {
    const result = await processPassage(input, ctx.ai);
    await ctx.db
      .insert(passages)
      .values({
        id: result.id,
        sessionId: ctx.sessionId,
        title: input.title,
        preset: input.preset,
        createdAt: result.createdAt,
        result: JSON.stringify(result),
      });
    return result;
  }),
  extractImageText: publicProcedure
    .input(extractImageTextInputSchema)
    .mutation(({ input, ctx }) => extractImageText(input, ctx.ai)),
  listHistory: publicProcedure.query(({ ctx }) =>
    ctx.db
      .select({
        id: passages.id,
        title: passages.title,
        preset: passages.preset,
        createdAt: passages.createdAt,
      })
      .from(passages)
      .where(eq(passages.sessionId, ctx.sessionId))
      .orderBy(desc(passages.createdAt))
      .limit(30),
  ),
  getById: publicProcedure.input(getByIdInputSchema).query(async ({ input, ctx }) => {
    const rows = await ctx.db
      .select({ result: passages.result })
      .from(passages)
      .where(and(eq(passages.id, input.id), eq(passages.sessionId, ctx.sessionId)))
      .limit(1);
    if (!rows[0]) throw new TRPCError({ code: "NOT_FOUND" });
    return processedPassageSchema.parse(JSON.parse(rows[0].result));
  }),
  submitFeedback: publicProcedure.input(feedbackInputSchema).mutation(async ({ input, ctx }) => {
    if (input.passageId) {
      const rows = await ctx.db
        .select({ id: passages.id })
        .from(passages)
        .where(and(eq(passages.id, input.passageId), eq(passages.sessionId, ctx.sessionId)))
        .limit(1);
      if (!rows.length) throw new TRPCError({ code: "NOT_FOUND" });
    }
    await ctx.db
      .insert(feedback)
      .values({ ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() });
    return { ok: true };
  }),
});
