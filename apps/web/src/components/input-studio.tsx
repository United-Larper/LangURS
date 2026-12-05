"use client";

import { Button } from "@LangURS/ui/components/button";
import { Progress } from "@LangURS/ui/components/progress";
import { Switch } from "@LangURS/ui/components/switch";
import { cn } from "@LangURS/ui/lib/utils";
import { ArrowRight, Camera, FileText, Loader2, Type } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { extractPdfPageOne, resizeImageFileToDataUrl, runBrowserOcr } from "@/lib/extractors";
import {
  LANGUAGE_OPTIONS,
  LEVEL_OPTIONS,
  type LearnerPreset,
  PRESET_OPTIONS,
  type ReadingLevel,
  type SamplePassage,
  type SourceType,
  type TargetLanguage,
} from "@/lib/rewriter-types";
import { PRESET_BANDS } from "@/lib/preset-colors";
import { useTRPCClient } from "@/utils/trpc";

import { RunningHead } from "./running-head";

interface InputStudioProps {
  samples: SamplePassage[];
  title: string;
  onTitleChange: (val: string) => void;
  sourceType: SourceType;
  onSourceTypeChange: (val: SourceType) => void;
  text: string;
  onTextChange: (val: string) => void;
  preset: LearnerPreset;
  onPresetChange: (val: LearnerPreset) => void;
  level: ReadingLevel;
  onLevelChange: (val: ReadingLevel) => void;
  language: TargetLanguage;
  onLanguageChange: (val: TargetLanguage) => void;
  includeVerification: boolean;
  onIncludeVerificationChange: (val: boolean) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
}

export function InputStudio({
  samples,
  title,
  onTitleChange,
  sourceType,
  onSourceTypeChange,
  text,
  onTextChange,
  preset,
  onPresetChange,
  level,
  onLevelChange,
  language,
  onLanguageChange,
  includeVerification,
  onIncludeVerificationChange,
  onSubmit,
  isSubmitting,
}: InputStudioProps) {
  const trpcClient = useTRPCClient();
  const [extractStatus, setExtractStatus] = React.useState<string | null>(null);
  const [ocrProgress, setOcrProgress] = React.useState<number | null>(null);

  const wordCount = React.useMemo(() => {
    const matches = text.trim().match(/\S+/g);
    return matches ? matches.length : 0;
  }, [text]);

  const handleOcrFromDataUrl = async (
    imageDataUrl: string,
    mimeType: "image/jpeg" | "image/png" | "image/webp",
  ) => {
    setExtractStatus("Checking Vision OCR...");
    setOcrProgress(15);

    try {
      const serverOcr = await trpcClient.rewrite.extractImageText.mutate({
        imageDataUrl,
        mimeType,
      });

      if (serverOcr.ok && serverOcr.text.trim()) {
        onTextChange(serverOcr.text.trim());
        toast.success(`Extracted textbook text using ${serverOcr.provider} Vision OCR.`);
        return;
      }
    } catch {
      // Fall back cleanly to client Tesseract OCR.
    }

    setExtractStatus("Running in-browser OCR (first run downloads language data)...");
    setOcrProgress(25);
    const extracted = await runBrowserOcr(imageDataUrl, (pct) => {
      setOcrProgress(Math.max(25, pct));
    });

    if (!extracted.trim()) {
      toast.error("No readable text found in image. Try a clearer photo or paste text directly.");
      return;
    }

    onTextChange(extracted);
    toast.success("Extracted text from image. Please verify before rewriting.");
  };

  const handlePdfUpload = async (file: File) => {
    setExtractStatus(`Reading page 1 of ${file.name}...`);
    setOcrProgress(10);
    try {
      const result = await extractPdfPageOne(file);
      if (result.pageCount > 1) {
        toast.info(`PDF has ${result.pageCount} pages; extracted page 1 per single-page scope.`);
      }
      if (!title.trim()) {
        onTitleChange(file.name.replace(/\.pdf$/i, ""));
      }
      if (!result.needsOcr && result.text.trim()) {
        onTextChange(result.text);
        toast.success("Extracted text from PDF page 1.");
      } else if (result.imageDataUrl) {
        await handleOcrFromDataUrl(result.imageDataUrl, "image/jpeg");
      } else {
        toast.error("Could not extract text from this PDF.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to parse PDF file.");
    } finally {
      setExtractStatus(null);
      setOcrProgress(null);
    }
  };

  const handleImageUpload = async (file: File) => {
    setExtractStatus(`Preparing ${file.name}...`);
    setOcrProgress(5);
    try {
      if (!title.trim()) {
        onTitleChange(file.name.replace(/\.[^.]+$/, ""));
      }
      const { dataUrl, mimeType } = await resizeImageFileToDataUrl(file);
      await handleOcrFromDataUrl(dataUrl, mimeType);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to process image.");
    } finally {
      setExtractStatus(null);
      setOcrProgress(null);
    }
  };

  const handlePickSample = (sample: SamplePassage) => {
    onSourceTypeChange("text");
    onTitleChange(sample.title);
    onTextChange(sample.text);
  };

  const labelClass = "font-display text-xs font-semibold tracking-[0.14em] uppercase";
  const fieldClass =
    "w-full border-2 border-ink bg-stock px-3 text-base text-ink placeholder:text-ink-soft";
  const sources: { id: SourceType; label: string; short: string; icon: typeof Type }[] = [
    { id: "text", label: "Paste text", short: "Paste", icon: Type },
    { id: "pdf", label: "PDF page", short: "PDF", icon: FileText },
    { id: "image", label: "Photo", short: "Photo", icon: Camera },
  ];

  return (
    <div className="flex flex-col gap-8">
      <header className="flex max-w-3xl flex-col gap-3">
        <h1 className="font-display text-4xl leading-tight font-semibold tracking-[-0.015em] sm:text-5xl">
          Rewrite a page
        </h1>
        <p className="text-lg leading-relaxed text-ink-soft">
          Bring one page from your textbook and pick how you read. The rewrite takes about half a
          minute, and the original stays one click away.
        </p>
      </header>

      {/* The open book: your page on the left, how you read on the right. */}
      <div className="grid grid-cols-1 border-2 border-ink lg:grid-cols-[1.1fr_1fr]">
        <section
          aria-labelledby="your-page"
          className="flex min-w-0 flex-col gap-6 p-5 sm:p-8 lg:border-r-2 lg:border-ink"
        >
          <RunningHead
            id="your-page"
            left="Your page"
            right={`${wordCount} ${wordCount === 1 ? "word" : "words"}`}
          />

          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className={cn(labelClass, "mb-2")}>Where is the page?</legend>
            <div className="grid grid-cols-3 border-2 border-ink">
              {sources.map(({ id, label, short, icon: Icon }) => {
                const checked = sourceType === id;
                return (
                  <label
                    key={id}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center justify-center gap-2 px-2 text-base font-semibold transition-colors not-first:border-l-2 not-first:border-ink has-focus-visible:outline-3 has-focus-visible:-outline-offset-6 has-focus-visible:outline-current",
                      checked ? "bg-ink text-stock" : "hover:bg-muted",
                    )}
                  >
                    <input
                      type="radio"
                      name="source-type"
                      value={id}
                      checked={checked}
                      onChange={() => onSourceTypeChange(id)}
                      className="sr-only"
                    />
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="sm:hidden">{short}</span>
                    <span className="hidden sm:inline">{label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {sourceType === "text" && samples.length > 0 ? (
            <div className="flex flex-col gap-2">
              <span className={labelClass} id="samples-label">
                Or try a sample page
              </span>
              <div className="flex flex-wrap gap-2" role="group" aria-labelledby="samples-label">
                {samples.map((sample) => {
                  const active = title === sample.title;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handlePickSample(sample)}
                      className={cn(
                        "min-h-11 border-2 border-ink px-3 text-base font-semibold transition-colors",
                        active ? "bg-ink text-stock" : "hover:bg-muted",
                      )}
                    >
                      {sample.title}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {sourceType === "pdf" || sourceType === "image" ? (
            <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-ink p-6 text-center transition-colors hover:bg-muted has-focus-visible:outline-3 has-focus-visible:-outline-offset-6 has-focus-visible:outline-current">
              {sourceType === "pdf" ? (
                <FileText className="size-6" aria-hidden="true" />
              ) : (
                <Camera className="size-6" aria-hidden="true" />
              )}
              <span className="text-lg font-semibold">
                {sourceType === "pdf" ? "Choose a PDF" : "Choose a photo or screenshot"}
              </span>
              <span className="max-w-[44ch] text-base text-ink-soft">
                {sourceType === "pdf"
                  ? "We read page 1. Scanned pages are read with OCR automatically."
                  : "PNG, JPG or WebP. The text is read out of the picture for you to check."}
              </span>
              <input
                type="file"
                accept={
                  sourceType === "pdf" ? "application/pdf,.pdf" : "image/png,image/jpeg,image/webp"
                }
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file)
                    void (sourceType === "pdf" ? handlePdfUpload(file) : handleImageUpload(file));
                  e.target.value = "";
                }}
              />
            </label>
          ) : null}

          {extractStatus ? (
            <div role="status" className="flex flex-col gap-2 border-2 border-ink p-4">
              <div className="flex items-center gap-2 text-base font-semibold">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>{extractStatus}</span>
              </div>
              {ocrProgress !== null ? <Progress value={ocrProgress} /> : null}
            </div>
          ) : null}

          <label className="flex flex-col gap-2">
            <span className={labelClass}>Page title (optional)</span>
            <input
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Chapter 4: Cellular respiration"
              className={cn(fieldClass, "h-12")}
            />
          </label>

          <label className="flex flex-1 flex-col gap-2">
            <span className={labelClass}>
              {sourceType === "text"
                ? "Page text"
                : "Text we found (fix anything before rewriting)"}
            </span>
            <textarea
              rows={12}
              value={text}
              onChange={(e) => onTextChange(e.target.value)}
              placeholder="Paste one dense page or section from your textbook."
              className={cn(fieldClass, "min-h-64 flex-1 resize-y py-3 leading-relaxed")}
            />
          </label>
        </section>

        <section
          aria-labelledby="how-you-read"
          className="flex min-w-0 flex-col gap-7 border-t-2 border-ink p-5 sm:p-8 lg:border-t-0"
        >
          <RunningHead id="how-you-read" left="How you read" />

          <fieldset className="flex min-w-0 flex-col">
            <legend className={cn(labelClass, "mb-2")}>Preset</legend>
            <div className="flex flex-col border-2 border-ink">
              {PRESET_OPTIONS.map((item) => {
                const checked = preset === item.id;
                const band = PRESET_BANDS[item.id];
                return (
                  <label
                    key={item.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors duration-300 not-first:border-t-2 not-first:border-ink has-focus-visible:outline-3 has-focus-visible:-outline-offset-6 has-focus-visible:outline-current",
                      checked ? "" : "hover:bg-muted",
                    )}
                    style={checked ? { backgroundColor: band.band, color: band.ink } : undefined}
                  >
                    <input
                      type="radio"
                      name="preset"
                      value={item.id}
                      checked={checked}
                      onChange={() => onPresetChange(item.id)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 border-2 border-current"
                      style={{ backgroundColor: checked ? band.ink : band.band }}
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-lg font-semibold">{item.label}</span>
                      <span className={cn("text-base", checked ? "" : "text-ink-soft")}>
                        {item.tagline}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="flex min-w-0 flex-col">
            <legend className={cn(labelClass, "mb-2")}>Reading level</legend>
            <div className="grid grid-cols-3 border-2 border-ink">
              {LEVEL_OPTIONS.map((opt) => {
                const checked = level === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={cn(
                      "flex min-h-14 cursor-pointer flex-col justify-center gap-0.5 px-3 py-2 transition-colors not-first:border-l-2 not-first:border-ink has-focus-visible:outline-3 has-focus-visible:-outline-offset-6 has-focus-visible:outline-current",
                      checked ? "bg-ink text-stock" : "hover:bg-muted",
                    )}
                  >
                    <input
                      type="radio"
                      name="level"
                      value={opt.id}
                      checked={checked}
                      onChange={() => onLevelChange(opt.id)}
                      className="sr-only"
                    />
                    <span className="text-base font-semibold">{opt.label}</span>
                    <span className={cn("text-sm", checked ? "" : "text-ink-soft")}>
                      {opt.gradeHint}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <label className="flex flex-col gap-2">
            <span className={labelClass}>Glossary language</span>
            <select
              value={language}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "en" || value === "es" || value === "zh" || value === "fr") {
                  onLanguageChange(value);
                }
              }}
              className={cn(fieldClass, "h-12 cursor-pointer font-semibold")}
            >
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label === l.nativeLabel ? l.label : `${l.label} (${l.nativeLabel})`}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-start justify-between gap-4 border-y border-rule py-4">
            <label htmlFor="verify-switch" className="flex cursor-pointer flex-col gap-1">
              <span className="text-base font-semibold">Check the meaning was kept</span>
              <span className="text-base text-ink-soft">
                Three questions about the original, answered from the rewrite alone.
              </span>
            </label>
            <Switch
              id="verify-switch"
              checked={includeVerification}
              onCheckedChange={(checked) => onIncludeVerificationChange(Boolean(checked))}
            />
          </div>

          <div className="mt-auto flex flex-col gap-3">
            <Button
              type="button"
              size="lg"
              className="press h-14 w-full text-lg"
              disabled={isSubmitting || Boolean(extractStatus) || !text.trim()}
              onClick={onSubmit}
            >
              {isSubmitting ? <Loader2 className="animate-spin" data-icon="inline-start" /> : null}
              Rewrite this page
              {isSubmitting ? null : <ArrowRight data-icon="inline-end" />}
            </Button>
            {!text.trim() ? (
              <p className="text-base text-ink-soft">Add some page text first.</p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
