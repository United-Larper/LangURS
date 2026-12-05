"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@LangURS/ui/components/accordion";
import type { ProcessedPassage } from "@/lib/rewriter-types";

interface EvidencePanelProps {
  passage: ProcessedPassage;
}
const label = "font-display text-xs font-semibold tracking-[0.14em] uppercase";

export function EvidencePanel({ passage }: EvidencePanelProps) {
  const { before, after } = passage.readability;
  const { verification } = passage;
  const measures = [
    {
      label: "Reading grade",
      before: before.gradeLevel.toFixed(1),
      after: after.gradeLevel.toFixed(1),
    },
    {
      label: "Reading ease",
      before: before.readingEase.toFixed(0),
      after: after.readingEase.toFixed(0),
    },
    {
      label: "Words per sentence",
      before: before.averageSentenceLength.toFixed(1),
      after: after.averageSentenceLength.toFixed(1),
    },
  ];
  return (
    <section aria-labelledby="evidence-heading" className="flex flex-col gap-5 text-ink">
      <h2 id="evidence-heading" className="font-display text-2xl font-semibold tracking-[-0.01em]">
        Readability and meaning
      </h2>
      {passage.mode === "demo-fallback" && (
        <div className="border-2 border-ink p-4 text-base" role="status">
          <p className="font-semibold">
            {passage.provider !== "local"
              ? "Some sections could not be rewritten"
              : "Preview mode: AI rewriting unavailable"}
          </p>
          <p className="mt-2">
            {passage.provider !== "local"
              ? `The AI provider (${passage.provider}) failed for part of this passage${passage.fallbackReason ? ` (${passage.fallbackReason})` : ""}. Those sections keep the original wording, and the glossary is hidden because it would be incomplete.`
              : `The original wording is kept${passage.fallbackReason && passage.fallbackReason !== "no AI configured" ? ` because ${passage.fallbackReason}` : " because no AI provider is configured"}. The text is not simplified and meaning is not verified. Add or check an AI key to use rewriting and the meaning check.`}
          </p>
          {passage.warnings?.length ? (
            <ul className="mt-2 list-disc pl-5">
              {passage.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
      <div className="grid gap-x-6 gap-y-2 border-y-2 border-ink py-4 text-lg sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center lg:gap-x-4">
        {measures.map((measure, index) => (
          <p key={measure.label} className="tabular-nums">
            {index > 0 && (
              <span aria-hidden="true" className="mr-4 hidden lg:inline">
                ·
              </span>
            )}
            {measure.label} <span className="sr-only">before </span>
            {measure.before}
            <span aria-hidden="true"> → </span>
            <span className="sr-only"> after </span>
            {measure.after}
          </p>
        ))}
        <p className="justify-self-start bg-band px-2 text-band-ink">
          {verification.status === "skipped"
            ? "Meaning check skipped"
            : `Meaning check ${verification.passedCount} of ${verification.totalCount} kept · ${verification.status}`}
        </p>
      </div>
      {verification.status === "skipped" && (
        <p className="text-base text-ink-soft">
          The meaning check was not completed. The original is available to compare.
        </p>
      )}
      {verification.items.length > 0 && (
        <Accordion>
          <AccordionItem value="verification-audit" className="border-b-2 border-ink">
            <AccordionTrigger className="min-h-11 text-base font-semibold">
              Inspect meaning check ({verification.passedCount}/{verification.totalCount} matched)
            </AccordionTrigger>
            <AccordionContent>
              {verification.initial && (
                <p className="pb-4 text-base text-ink-soft">
                  {verification.passedCount > verification.initial.passedCount
                    ? `The first draft matched ${verification.initial.passedCount} of ${verification.initial.totalCount}. A revision improved the result.`
                    : `A revision was tried but did not score higher; the first draft is shown (${verification.passedCount} of ${verification.totalCount}).`}
                </p>
              )}
              <ol className="flex flex-col gap-6">
                {verification.items.map((item, index) => (
                  <li
                    key={index}
                    className="flex flex-col gap-3 border-t border-rule pt-4 text-base"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <p className="font-semibold">
                        {index + 1}. {item.question}
                      </p>
                      <span
                        className={`${label} shrink-0 px-2 py-1 ${item.status === "pass" ? "bg-band text-band-ink" : item.status === "fail" ? "bg-destructive text-white" : "border-2 border-ink"}`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className={label}>From the original</p>
                        <p className="mt-1">{item.originalAnswer}</p>
                      </div>
                      <div>
                        <p className={label}>From the rewrite</p>
                        <p className="mt-1">{item.rewriteAnswer}</p>
                      </div>
                    </div>
                    <p className="text-ink-soft">{item.reason}</p>
                  </li>
                ))}
              </ol>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}
    </section>
  );
}
