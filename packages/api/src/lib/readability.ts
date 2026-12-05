import type { Readability } from "../schemas/rewrite";

export function readability(text: string): Readability {
  const words = text.match(/[a-z]+(?:['-][a-z]+)*/gi) ?? [];
  if (!words.length)
    return { gradeLevel: 0, readingEase: 0, averageSentenceLength: 0, wordCount: 0 };
  const sentences = Math.max(1, (text.match(/[.!?]+(?=\s|$)/g) ?? []).length);
  const syllables = words.reduce((sum, word) => {
    const normalized = word.toLowerCase().replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
    return sum + Math.max(1, (normalized.match(/[aeiouy]+/g) ?? []).length);
  }, 0);
  const averageSentenceLength = words.length / sentences;
  const perWord = syllables / words.length;
  const round = (value: number) => Math.round(value * 100) / 100;
  return {
    gradeLevel: round(0.39 * averageSentenceLength + 11.8 * perWord - 15.59),
    readingEase: round(206.835 - 1.015 * averageSentenceLength - 84.6 * perWord),
    averageSentenceLength: round(averageSentenceLength),
    wordCount: words.length,
  };
}
