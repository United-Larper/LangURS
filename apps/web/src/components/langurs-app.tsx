"use client";

import { Button } from "@LangURS/ui/components/button";
import { cn } from "@LangURS/ui/lib/utils";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useSearchParams } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { AccessibleReader } from "@/components/accessible-reader";
import { Cartouche } from "@/components/cartouche";
import { BAND_CONTROL } from "@/components/header";
import { EvidencePanel } from "@/components/evidence-panel";
import { GlossaryPanel } from "@/components/glossary-panel";
import { InputStudio } from "@/components/input-studio";
import { ProcessingStepper } from "@/components/processing-stepper";
import { ReaderToolbar } from "@/components/reader-toolbar";
import { useTts } from "@/hooks/use-tts";
import {
  type AccessibilitySettings,
  DEFAULT_SETTINGS_BY_PRESET,
  LANGUAGE_OPTIONS,
  LEVEL_OPTIONS,
  type LearnerPreset,
  PRESET_OPTIONS,
  type ProcessedPassage,
  type ReadingLevel,
  type SourceType,
  type TargetLanguage,
} from "@/lib/rewriter-types";
import { applyPreset, readStoredPreset, usePresetTheme } from "@/lib/preset-theme";
import { takeStudioHandoff } from "@/lib/studio-handoff";
import { useTRPC } from "@/utils/trpc";

type ScreenPhase = "input" | "processing" | "reader";

const REWRITTEN_AT = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function formatRewrittenAt(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "just now" : REWRITTEN_AT.format(date);
}

const STATIONS: { id: ScreenPhase; label: string }[] = [
  { id: "input", label: "Your page" },
  { id: "processing", label: "Rewriting" },
  { id: "reader", label: "Read" },
];

export function LangursApp() {
  const trpc = useTRPC();
  const searchParams = useSearchParams();
  const requestedId = searchParams.get("id");
  const requestedSample = searchParams.get("sample");
  const requestedPreset = PRESET_OPTIONS.find((p) => p.id === searchParams.get("preset"))?.id;
  // The Index's Rewrite button lands here with ?run=1; start once, then forget it.
  const autoRunRef = React.useRef(searchParams.get("run") === "1");
  const handoffRef = React.useRef(false);

  const [phase, setPhase] = React.useState<ScreenPhase>("input");
  const [processingStage, setProcessingStage] = React.useState(1);

  const [title, setTitle] = React.useState("");
  const [sourceType, setSourceType] = React.useState<SourceType>("text");
  const [text, setText] = React.useState("");
  const [preset, setPreset] = React.useState<LearnerPreset>(requestedPreset ?? "dyslexia");
  const [level, setLevel] = React.useState<ReadingLevel>("simple");
  const [language, setLanguage] = React.useState<TargetLanguage>("en");
  const [includeVerification, setIncludeVerification] = React.useState(true);

  const [readerSettings, setReaderSettings] = React.useState<AccessibilitySettings>(
    DEFAULT_SETTINGS_BY_PRESET[requestedPreset ?? "dyslexia"],
  );
  const [result, setResult] = React.useState<ProcessedPassage | null>(null);
  // Bumped on submit and on cancel so a late response from a cancelled run is ignored.
  const requestIdRef = React.useRef(0);

  const samplesQuery = useQuery({
    ...trpc.rewrite.samples.queryOptions(),
    retry: false,
  });

  const savedQuery = useQuery({
    ...trpc.rewrite.getById.queryOptions({ id: requestedId ?? "" }),
    enabled: Boolean(requestedId),
    retry: false,
  });

  React.useEffect(() => {
    const saved = savedQuery.data;
    if (saved) {
      // Restore the request context so the reader, TTS voice and glossary match the saved run.
      setTitle(saved.title ?? "");
      setText(saved.originalText);
      if (saved.sourceType) setSourceType(saved.sourceType);
      if (saved.preset) {
        setPreset(saved.preset);
        setReaderSettings(DEFAULT_SETTINGS_BY_PRESET[saved.preset]);
      }
      if (saved.level) setLevel(saved.level);
      if (saved.language) setLanguage(saved.language);
      setResult(saved);
      setPhase("reader");
    }
  }, [savedQuery.data]);

  // A page pasted on the Index arrives through session storage; it wins over samples.
  React.useEffect(() => {
    const handoff = takeStudioHandoff();
    if (handoff) {
      handoffRef.current = true;
      setTitle(handoff.title);
      setText(handoff.text);
      setSourceType("text");
    }
    if (!requestedPreset && !requestedId) {
      const stored = readStoredPreset();
      if (stored) {
        setPreset(stored);
        setReaderSettings(DEFAULT_SETTINGS_BY_PRESET[stored]);
      }
    }
    // Run once on mount: the hand-off is consumed on read.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  usePresetTheme(preset);

  // Pre-fill the requested (or first) sample passage if the user hasn't typed yet.
  React.useEffect(() => {
    const samples = samplesQuery.data;
    if (!samples?.length || text || requestedId || handoffRef.current) return;
    const sample = samples.find((s) => s.id === requestedSample) ?? samples[0];
    setTitle(sample.title);
    setText(sample.text);
  }, [samplesQuery.data, text, requestedId, requestedSample]);

  const handlePresetChange = (nextPreset: LearnerPreset) => {
    setPreset(nextPreset);
    applyPreset(nextPreset);
    setReaderSettings(DEFAULT_SETTINGS_BY_PRESET[nextPreset]);
  };

  const processMutation = useMutation(trpc.rewrite.process.mutationOptions());

  // Advance the visual stepper calmly while waiting on the pipeline mutation.
  React.useEffect(() => {
    if (phase !== "processing") {
      setProcessingStage(1);
      return;
    }
    const timer = window.setInterval(() => {
      setProcessingStage((prev) => (prev < 4 ? prev + 1 : prev));
    }, 900);
    return () => window.clearInterval(timer);
  }, [phase]);

  const tts = useTts(result?.sections ?? [], language);

  const handleSubmit = () => {
    if (!text.trim()) {
      toast.error("Please paste or upload a textbook passage first.");
      return;
    }
    const requestId = ++requestIdRef.current;
    setPhase("processing");
    setProcessingStage(2);
    processMutation.mutate(
      {
        title: title.trim() || undefined,
        sourceType,
        text: text.trim(),
        preset,
        level,
        language,
        includeVerification,
      },
      {
        onSuccess: (data) => {
          if (requestId !== requestIdRef.current) return;
          setResult(data);
          setPhase("reader");
          toast.success("Accessible passage ready.");
        },
        onError: (err) => {
          if (requestId !== requestIdRef.current) return;
          setPhase("input");
          toast.error(err.message || "Could not process textbook passage.");
        },
      },
    );
  };

  React.useEffect(() => {
    if (!autoRunRef.current || !text.trim() || requestedId || phase !== "input") return;
    autoRunRef.current = false;
    window.history.replaceState(null, "", "/studio");
    handleSubmit();
    // handleSubmit reads the latest state through this render's closure.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [text, phase, requestedId]);

  const handleCancel = () => {
    requestIdRef.current++;
    setPhase("input");
  };

  const activePresetLabel = PRESET_OPTIONS.find((p) => p.id === preset)?.label ?? "Balanced";
  const activeLevelLabel = LEVEL_OPTIONS.find((l) => l.id === level)?.label ?? "Simple";
  const activeLanguageLabel = LANGUAGE_OPTIONS.find((l) => l.id === language)?.label ?? "English";

  return (
    <main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Steps">
          <ol className="flex flex-wrap items-center border-2 border-ink">
            {STATIONS.map((station, idx) => {
              const current = phase === station.id;
              const reachable =
                station.id === "input" || (station.id === "reader" && Boolean(result));
              const content = (
                <>
                  <span
                    aria-hidden="true"
                    className="flex size-6 items-center justify-center border-2 border-current font-display text-xs font-bold"
                  >
                    {idx + 1}
                  </span>
                  {station.label}
                </>
              );
              const cls = cn(
                "flex min-h-11 items-center gap-2 px-3 text-sm font-semibold sm:px-4 sm:text-base",
                current
                  ? "bg-highlight text-[#161616]"
                  : reachable
                    ? "hover:bg-muted"
                    : "text-ink-soft",
              );
              return (
                <li key={station.id} className="not-first:border-l-2 not-first:border-ink">
                  {reachable && !current && phase !== "processing" ? (
                    <button
                      type="button"
                      className={cls}
                      onClick={() => {
                        tts.stop();
                        setPhase(station.id);
                      }}
                    >
                      {content}
                    </button>
                  ) : (
                    <span className={cls} aria-current={current ? "step" : undefined}>
                      {content}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {phase === "input" ? (
        <InputStudio
          samples={samplesQuery.data ?? []}
          title={title}
          onTitleChange={setTitle}
          sourceType={sourceType}
          onSourceTypeChange={setSourceType}
          text={text}
          onTextChange={setText}
          preset={preset}
          onPresetChange={handlePresetChange}
          level={level}
          onLevelChange={setLevel}
          language={language}
          onLanguageChange={setLanguage}
          includeVerification={includeVerification}
          onIncludeVerificationChange={setIncludeVerification}
          onSubmit={handleSubmit}
          isSubmitting={processMutation.isPending && phase !== "input"}
        />
      ) : null}

      {phase === "processing" ? (
        <ProcessingStepper currentStage={processingStage} preset={preset} onCancel={handleCancel} />
      ) : null}

      {phase === "reader" && result ? (
        <div className="flex flex-col gap-5">
          {/* Every rewritten page gets its own cover, in its preset's colour. */}
          <div className="relative flex flex-col gap-6 bg-band px-5 py-8 text-band-ink transition-colors duration-500 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-2 before:h-0.5 before:bg-band-ink/35 sm:flex-row sm:items-end sm:justify-between sm:px-10 sm:py-10">
            <div className="flex items-start gap-5">
              <Cartouche className="mt-1 h-12 w-16 sm:h-14 sm:w-20" />
              <div className="flex flex-col gap-2">
                <h1 className="font-display text-4xl leading-tight font-semibold tracking-[-0.015em] sm:text-5xl">
                  {title.trim() || "Your rewritten page"}
                </h1>
                <p className="font-display text-base font-semibold sm:text-lg">
                  {activePresetLabel} · {activeLevelLabel} · {activeLanguageLabel} glossary
                </p>
                <p className="text-base">Rewritten {formatRewrittenAt(result.createdAt)}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className={cn("self-start border-2 sm:self-auto", BAND_CONTROL)}
              onClick={() => {
                tts.stop();
                setPhase("input");
              }}
            >
              <ArrowLeft data-icon="inline-start" />
              Change the page
            </Button>
          </div>

          <EvidencePanel passage={result} />

          <ReaderToolbar
            settings={readerSettings}
            onChange={setReaderSettings}
            onResetPreset={() => setReaderSettings(DEFAULT_SETTINGS_BY_PRESET[preset])}
            tts={tts}
          />

          <div className="grid grid-cols-1 gap-10 xl:grid-cols-[1fr_360px]">
            <AccessibleReader
              passage={result}
              settings={readerSettings}
              activeWord={tts.activeWord}
              onSpeakFromChunk={tts.playFromChunk}
            />

            <GlossaryPanel
              glossary={result.glossary}
              language={language}
              passageId={result.id}
              preset={preset}
            />
          </div>
        </div>
      ) : null}
    </main>
  );
}
