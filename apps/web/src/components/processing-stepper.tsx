"use client";

import { Button } from "@LangURS/ui/components/button";
import { cn } from "@LangURS/ui/lib/utils";
import { Check } from "lucide-react";
import * as React from "react";

import { UntangleVisual } from "@/components/landing/untangle-visual";
import type { LearnerPreset } from "@/lib/rewriter-types";
import { PRESET_BANDS } from "@/lib/preset-colors";
import { useIsDark } from "@/lib/use-is-dark";

import { RunningHead } from "./running-head";

const PIPELINE_STEPS = [
  "Reading your page",
  "Splitting it into short sections",
  "Rewriting for how you read",
  "Picking key terms for the glossary",
  "Checking the meaning was kept",
] as const;

interface ProcessingStepperProps {
  currentStage: number;
  preset?: LearnerPreset;
  onCancel?: () => void;
}

export function ProcessingStepper({
  currentStage,
  preset = "dyslexia",
  onCancel,
}: ProcessingStepperProps) {
  const dark = useIsDark();
  const clamped = Math.min(PIPELINE_STEPS.length, Math.max(1, currentStage));

  return (
    <section
      aria-labelledby="processing-title"
      className="mx-auto grid w-full max-w-5xl grid-cols-1 border-2 border-ink lg:grid-cols-[1fr_1.1fr]"
    >
      <div className="flex flex-col gap-6 p-6 sm:p-8 lg:border-r-2 lg:border-ink">
        <RunningHead left="Rewriting" right={`Step ${clamped} of ${PIPELINE_STEPS.length}`} />
        <div className="flex flex-col gap-2">
          <h1
            id="processing-title"
            className="font-display text-3xl leading-tight font-semibold tracking-[-0.01em] sm:text-4xl"
          >
            Untangling your page
          </h1>
          <p className="text-lg leading-relaxed text-ink-soft">
            This usually takes 20 to 40 seconds. If a fact goes missing, LangURS rewrites once more
            before showing you.
          </p>
        </div>

        <ol aria-live="polite" className="flex flex-col">
          {PIPELINE_STEPS.map((label, idx) => {
            const stepNum = idx + 1;
            const isDone = stepNum < clamped;
            const isCurrent = stepNum === clamped;
            return (
              <li
                key={label}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-3 border-b border-rule text-base",
                  isCurrent ? "font-semibold" : isDone ? "text-ink" : "text-ink-soft",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center border-2 font-display text-sm font-bold tabular-nums",
                    isCurrent
                      ? "border-ink bg-highlight text-[#161616]"
                      : isDone
                        ? "border-ink bg-ink text-stock"
                        : "border-rule",
                  )}
                >
                  {isDone ? <Check className="size-4" /> : stepNum}
                </span>
                <span>{label}</span>
                {isDone ? <span className="sr-only">(done)</span> : null}
              </li>
            );
          })}
        </ol>

        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            className="self-start border-2 border-ink"
            onClick={onCancel}
          >
            Stop and go back
          </Button>
        ) : null}
      </div>

      <div className="min-h-56 border-t-2 border-ink lg:border-t-0">
        <UntangleVisual
          className="h-full min-h-56 w-full"
          colors={{
            ground: dark ? "#131313" : "#ffffff",
            ink: dark ? "#edebe6" : "#161616",
            inkSoft: dark ? "#5a5852" : "#c9c6bf",
            accent: PRESET_BANDS[preset].band,
          }}
          label="Your page being untangled into short, spaced lines"
        />
      </div>
    </section>
  );
}
