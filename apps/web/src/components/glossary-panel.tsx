"use client";

import {
  type GlossaryEntry,
  LANGUAGE_OPTIONS,
  type LearnerPreset,
  type TargetLanguage,
} from "@/lib/rewriter-types";
import { FeedbackDialog } from "./feedback-dialog";

interface GlossaryPanelProps {
  glossary: GlossaryEntry[];
  language: TargetLanguage;
  passageId?: string;
  preset: LearnerPreset;
}

export function GlossaryPanel({ glossary, language, passageId, preset }: GlossaryPanelProps) {
  const langMeta = LANGUAGE_OPTIONS.find((item) => item.id === language);
  return (
    <aside className="flex flex-col gap-4 text-ink xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:self-start xl:overflow-y-auto">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-semibold tracking-[-0.01em]">Glossary</h2>
        <span className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
          {langMeta?.label ?? "English"}
        </span>
      </div>
      {glossary.length === 0 ? (
        <p className="border-t border-rule pt-4 text-base text-ink-soft">
          No glossary terms are available for this passage.
        </p>
      ) : (
        <dl>
          {glossary.map((entry, index) => (
            <div
              key={`${entry.term}-${index}`}
              className="flex flex-col gap-2 border-t border-rule py-4"
            >
              <dt className="text-lg font-semibold">{entry.term}</dt>
              <dd className="text-base">{entry.simpleEnglish}</dd>
              {language !== "en" && (entry.homeTerm || entry.homeExplanation) && (
                <dd lang={language} className="text-base text-ink-soft">
                  {entry.homeTerm && (
                    <span className="font-semibold">
                      {entry.homeTerm}
                      {entry.homeExplanation ? ": " : ""}
                    </span>
                  )}
                  {entry.homeExplanation}
                </dd>
              )}
            </div>
          ))}
        </dl>
      )}
      <div className="border-t-2 border-ink pt-4">
        <FeedbackDialog passageId={passageId} preset={preset} />
      </div>
    </aside>
  );
}
