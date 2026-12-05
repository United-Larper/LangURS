import { z } from "zod";

export const learnerPresetSchema = z.enum(["dyslexia", "adhd", "esl", "custom"]);
export const readingLevelSchema = z.enum(["simple", "middle", "near_original"]);
export const targetLanguageSchema = z.enum(["en", "es", "zh", "fr"]);
export const sourceTypeSchema = z.enum(["text", "pdf", "image"]);
export type LearnerPreset = z.infer<typeof learnerPresetSchema>;
export type ReadingLevel = z.infer<typeof readingLevelSchema>;
export type TargetLanguage = z.infer<typeof targetLanguageSchema>;
export type SourceType = z.infer<typeof sourceTypeSchema>;

export const processInputSchema = z.object({
  title: z.string().trim().max(200).optional(),
  sourceType: sourceTypeSchema,
  text: z.string().trim().min(1).max(30000),
  preset: learnerPresetSchema,
  level: readingLevelSchema,
  language: targetLanguageSchema,
  includeVerification: z.boolean().optional(),
});
export type ProcessInput = z.infer<typeof processInputSchema>;

export const readabilitySchema = z.object({
  gradeLevel: z.number(),
  readingEase: z.number(),
  averageSentenceLength: z.number(),
  wordCount: z.number(),
});
export const sectionSchema = z.object({
  index: z.number().int().nonnegative(),
  originalSection: z.string(),
  keyIdea: z.string(),
  chunks: z.array(z.string()),
  checkQuestion: z.object({ question: z.string(), answer: z.string() }),
});
export const glossaryEntrySchema = z.object({
  term: z.string(),
  simpleEnglish: z.string(),
  homeTerm: z.string(),
  homeExplanation: z.string(),
});
export const verificationItemSchema = z.object({
  question: z.string(),
  originalAnswer: z.string(),
  rewriteAnswer: z.string(),
  status: z.enum(["pass", "partial", "fail"]),
  reason: z.string(),
});
export const verificationSchema = z.object({
  passedCount: z.number().int().nonnegative(),
  totalCount: z.number().int().nonnegative(),
  status: z.enum(["pass", "partial", "fail", "skipped"]),
  items: z.array(verificationItemSchema),
  initial: z
    .object({
      passedCount: z.number().int().nonnegative(),
      totalCount: z.number().int().nonnegative(),
      status: z.enum(["pass", "partial", "fail", "skipped"]),
    })
    .optional(),
});
export const processedPassageSchema = z.object({
  id: z.string(),
  mode: z.enum(["ai", "demo-fallback"]),
  provider: z.string(),
  originalText: z.string(),
  readability: z.object({ before: readabilitySchema, after: readabilitySchema }),
  sections: z.array(sectionSchema),
  glossary: z.array(glossaryEntrySchema),
  verification: verificationSchema,
  createdAt: z.string(),
  title: z.string().optional(),
  preset: learnerPresetSchema.optional(),
  level: readingLevelSchema.optional(),
  language: targetLanguageSchema.optional(),
  sourceType: sourceTypeSchema.optional(),
  fallbackReason: z.string().optional(),
  warnings: z.array(z.string()).optional(),
});
export type ProcessedPassage = z.infer<typeof processedPassageSchema>;
export type Readability = z.infer<typeof readabilitySchema>;
export type Section = z.infer<typeof sectionSchema>;
export type GlossaryEntry = z.infer<typeof glossaryEntrySchema>;
export type Verification = z.infer<typeof verificationSchema>;
export const extractImageTextInputSchema = z.object({
  imageDataUrl: z.string().max(8_000_000),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});
export const getByIdInputSchema = z.object({ id: z.string().min(1).max(100) });
export const feedbackInputSchema = z.object({
  passageId: z.string().max(100).optional(),
  preset: learnerPresetSchema,
  userGroup: z.string().trim().min(1).max(100),
  quote: z.string().trim().min(1).max(2000),
  helpfulRating: z.number().int().min(1).max(5),
});
