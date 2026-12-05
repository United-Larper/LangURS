"use client";

import { Volume2 } from "lucide-react";
import * as React from "react";
import type { ActiveWordPointer } from "@/hooks/use-tts";
import {
  type AccessibilitySettings,
  FONT_CLASS_MAP,
  type ProcessedPassage,
  READER_THEMES,
} from "@/lib/rewriter-types";

interface AccessibleReaderProps {
  passage: ProcessedPassage;
  settings: AccessibilitySettings;
  activeWord: ActiveWordPointer | null;
  onSpeakFromChunk: (sectionIndex: number, chunkIndex: number) => void;
}

export function AccessibleReader({
  passage,
  settings,
  activeWord,
  onSpeakFromChunk,
}: AccessibleReaderProps) {
  const [revealedAnswers, setRevealedAnswers] = React.useState<Record<number, boolean>>({});
  const theme = READER_THEMES[settings.tint];
  const glossaryTokens = React.useMemo(
    () =>
      new Set(
        passage.glossary
          .flatMap((entry) => entry.term.toLowerCase().split(/\s+/))
          .map((word) => word.replace(/[^a-z0-9]/g, ""))
          .filter(
            (word) => word.length >= 4 && !["with", "from", "that", "into", "this"].includes(word),
          ),
      ),
    [passage.glossary],
  );
  const questions = React.useMemo(() => {
    const seen = new Set<string>();
    return passage.sections.map((section) => {
      const question = section.checkQuestion.question.trim();
      const normalized = question.toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      if (!normalized || seen.has(normalized)) return "";
      seen.add(normalized);
      return question.endsWith("?") ? question : `${question.replace(/[.!]+$/, "")}?`;
    });
  }, [passage.sections]);
  const label = "font-display text-xs font-semibold tracking-[0.14em] uppercase";
  return (
    <div className="flex flex-col gap-16">
      {passage.sections.map((section, position) => {
        const isAnswerOpen = Boolean(revealedAnswers[section.index]);
        return (
          <article key={section.index} className="flex flex-col gap-5">
            <div
              className={`${label} flex items-center justify-between gap-3 border-b border-ink pb-2 text-ink`}
            >
              <span>Section {section.index + 1}</span>
              <span>Key idea</span>
            </div>
            {section.keyIdea && (
              <p className="bg-band px-4 py-3 font-display text-xl font-semibold text-band-ink">
                {section.keyIdea}
              </p>
            )}
            <div
              className={`flex flex-col gap-6 p-4 sm:p-6 ${theme.surfaceClass} ${FONT_CLASS_MAP[settings.font]}`}
            >
              <div>
                <button
                  type="button"
                  onClick={() => onSpeakFromChunk(section.index, 0)}
                  className="inline-flex min-h-11 items-center gap-2 text-base font-semibold underline underline-offset-4"
                >
                  <Volume2 aria-hidden="true" className="size-4" /> Listen to section{" "}
                  {section.index + 1}
                </button>
              </div>
              <div
                className={
                  settings.showOriginal ? "grid gap-6 lg:grid-cols-2" : "flex flex-col gap-4"
                }
              >
                <div className="flex max-w-[65ch] flex-col gap-5">
                  {settings.showOriginal && <span className={label}>Accessible rewrite</span>}
                  {section.chunks.map((chunk, chunkIndex) => {
                    const words = chunk.trim().split(/\s+/).filter(Boolean);
                    const isActiveChunk =
                      activeWord?.sectionIndex === section.index &&
                      activeWord?.chunkIndex === chunkIndex;
                    return (
                      <p
                        key={chunkIndex}
                        style={{
                          fontSize: `${Math.max(16, settings.fontSize)}px`,
                          lineHeight: settings.lineHeight,
                          letterSpacing: `${settings.letterSpacing}em`,
                        }}
                      >
                        {words.map((word, wordIndex) => {
                          const spoken = isActiveChunk && activeWord?.wordIndex === wordIndex;
                          const term =
                            settings.highlightKeyTerms &&
                            glossaryTokens.has(word.toLowerCase().replace(/[^a-z0-9]/g, ""));
                          return (
                            <React.Fragment key={wordIndex}>
                              <span
                                className={
                                  spoken
                                    ? "bg-highlight text-[#161616]"
                                    : term
                                      ? "font-bold"
                                      : undefined
                                }
                              >
                                {word}
                              </span>
                              {wordIndex < words.length - 1 ? " " : ""}
                            </React.Fragment>
                          );
                        })}
                      </p>
                    );
                  })}
                </div>
                {settings.showOriginal && (
                  <div
                    className={`flex flex-col gap-3 border-t-2 pt-5 lg:border-t-0 lg:border-l-2 lg:pt-0 lg:pl-6 ${settings.tint === "night" ? `${theme.mutedClass} border-current` : "border-ink text-ink-soft"}`}
                  >
                    <span className={label}>Original textbook section</span>
                    <p
                      style={{
                        fontSize: `${Math.max(16, settings.fontSize - 2)}px`,
                        lineHeight: Math.max(1.5, settings.lineHeight - 0.15),
                        letterSpacing: `${settings.letterSpacing}em`,
                      }}
                    >
                      {section.originalSection}
                    </p>
                  </div>
                )}
              </div>
              {questions[position] && (
                <div
                  className={`flex flex-col gap-2 border-t pt-5 ${settings.tint === "night" ? "border-current" : "border-rule"}`}
                >
                  <span className={label}>Check yourself</span>
                  <p className="text-base font-semibold">{questions[position]}</p>
                  <div>
                    <button
                      type="button"
                      className="min-h-11 text-base underline underline-offset-4"
                      aria-expanded={isAnswerOpen}
                      onClick={() =>
                        setRevealedAnswers((previous) => ({
                          ...previous,
                          [section.index]: !previous[section.index],
                        }))
                      }
                    >
                      {isAnswerOpen ? "Hide answer" : "Reveal answer"}
                    </button>
                  </div>
                  {isAnswerOpen && <p className="text-base">{section.checkQuestion.answer}</p>}
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
