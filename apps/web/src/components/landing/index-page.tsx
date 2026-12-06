"use client";

import { Button } from "@LangURS/ui/components/button";
import { cn } from "@LangURS/ui/lib/utils";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

import { Cartouche } from "@/components/cartouche";
import { DEMO_ORIGINAL, DEMO_RUNS, type DemoPreset } from "@/lib/landing-demo";
import { PRESET_BANDS } from "@/lib/preset-colors";
import { useIsDark } from "@/lib/use-is-dark";
import { applyPreset, readStoredPreset } from "@/lib/preset-theme";
import { giveStudioHandoff } from "@/lib/studio-handoff";

import { UntangleVisual } from "./untangle-visual";

const PRESETS: { id: DemoPreset; label: string; hint: string }[] = [
  { id: "dyslexia", label: "Dyslexia", hint: "Spacing, short lines, audio" },
  { id: "adhd", label: "ADHD", hint: "Small chunks, one key idea" },
  { id: "esl", label: "ESL", hint: "Plain English, home-language glossary" },
];

const SAMPLES = [
  { id: "biology", title: "Biology: Photosynthesis" },
  { id: "history", title: "World History: Printing" },
  { id: "algebra", title: "Algebra: Equations" },
  { id: "physics", title: "Physics: Motion" },
] as const;

const OWN_PAGE = "own";

export function IndexPage() {
  const [preset, setPresetState] = React.useState<DemoPreset>("dyslexia");

  React.useEffect(() => {
    const stored = readStoredPreset();
    if (stored && stored !== "custom") setPresetState(stored);
  }, []);

  const setPreset = (next: DemoPreset) => {
    setPresetState(next);
    applyPreset(next);
  };

  return (
    <main id="main" className="flex flex-col">
      <Cover preset={preset} onPresetChange={setPreset} />
      <Spread preset={preset} onPresetChange={setPreset} />
      <MeaningCheck preset={preset} />
      <BackCover />
    </main>
  );
}

/* ------------------------------------------------------------------ cover */

function Cover({
  preset,
  onPresetChange,
}: {
  preset: DemoPreset;
  onPresetChange: (p: DemoPreset) => void;
}) {
  const router = useRouter();
  const [source, setSource] = React.useState<string>(SAMPLES[0].id);
  const [ownText, setOwnText] = React.useState("");
  const [error, setError] = React.useState("");
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const run = DEMO_RUNS[preset];
  const dark = useIsDark();

  const handleRewrite = (event: React.FormEvent) => {
    event.preventDefault();
    if (source === OWN_PAGE) {
      const text = ownText.trim();
      if (text.split(/\s+/).length < 12) {
        setError("Paste at least a few sentences from your textbook, or pick a sample page.");
        textareaRef.current?.focus();
        return;
      }
      giveStudioHandoff({ title: "My textbook page", text, preset });
      router.push(`/studio?preset=${preset}&run=1`);
      return;
    }
    router.push(`/studio?preset=${preset}&sample=${source}&run=1`);
  };

  return (
    <section
      aria-labelledby="cover-title"
      className="relative flex min-h-[calc(100svh-6rem)] flex-col lg:min-h-[calc(100svh-9rem)]"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-6 px-4 pt-8 pb-12 text-center sm:px-8 lg:pb-10">
        <div className="cover-enter flex flex-col items-center gap-5">
          <h1
            id="cover-title"
            className="max-w-[16ch] font-display text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.02] font-semibold tracking-[-0.02em]"
          >
            Any textbook page, rewritten for how you read.
          </h1>
          <p className="max-w-[54ch] text-lg leading-relaxed text-ink-soft sm:text-xl">
            Paste a page or try a sample. LangURS breaks it into short parts, reads it aloud, and
            checks that nothing important was lost.
          </p>
          <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-4">
            <Button
              render={<Link href="/studio" />}
              nativeButton={false}
              variant="outline"
              size="lg"
              className="press h-12 border-2 border-ink px-5 text-base"
            >
              Open the Studio
              <ArrowRight data-icon="inline-end" />
            </Button>
            <span className="text-base text-ink-soft">
              Paste text, upload a PDF, or add a photo.
            </span>
          </div>
        </div>

        <div className="cover-enter-late h-36 w-full max-w-4xl border-y-2 border-ink sm:h-44">
          <UntangleVisual
            className="h-full w-full [&_.untangle-toggle]:focus-visible:outline-ink"
            colors={{
              ground: dark ? "#131313" : "#ffffff",
              ink: dark ? "#edebe6" : "#161616",
              inkSoft: dark ? "#7a776f" : "#9a968d",
              accent: PRESET_BANDS[preset].band,
            }}
          />
        </div>

        <form
          onSubmit={handleRewrite}
          className="cover-enter-late flex w-full max-w-4xl flex-col gap-4 text-left"
          noValidate
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <PresetPicker
              legend="How do you read best?"
              name="cover-preset"
              value={preset}
              onChange={onPresetChange}
              className="lg:flex-[1.4]"
            />
            <label className="flex flex-col gap-1.5 lg:flex-1">
              <span className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                Which page?{" "}
                <span className="font-sans font-normal tracking-normal normal-case text-ink-soft">
                  Paste yours or pick a sample
                </span>
              </span>
              <select
                value={source}
                onChange={(e) => {
                  setSource(e.target.value);
                  setError("");
                }}
                className="h-12 w-full cursor-pointer border-2 border-ink bg-stock px-3 text-base font-semibold text-ink"
              >
                <optgroup label="Your own material">
                  <option value={OWN_PAGE}>Paste my own text…</option>
                </optgroup>
                <optgroup label="Sample pages">
                  {SAMPLES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
            <Button type="submit" size="lg" className="press h-12 lg:flex-none">
              Rewrite this page
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>

          {source === OWN_PAGE ? (
            <label className="flex flex-col gap-1.5">
              <span className="font-display text-xs font-semibold tracking-[0.14em] uppercase">
                Your textbook page
              </span>
              <textarea
                ref={textareaRef}
                value={ownText}
                onChange={(e) => {
                  setOwnText(e.target.value);
                  if (error) setError("");
                }}
                rows={5}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "own-page-error" : undefined}
                placeholder="Paste one page of text here. For PDFs and photos, use the Studio."
                className="w-full resize-y border-2 border-ink bg-stock p-3 text-base leading-relaxed text-ink placeholder:text-ink-soft"
              />
              {error ? (
                <span
                  id="own-page-error"
                  role="alert"
                  className="text-sm font-semibold text-destructive"
                >
                  {error}
                </span>
              ) : null}
            </label>
          ) : null}
        </form>
      </div>

      {/* Bottom band of the cover: the imprint oval sits on its edge. */}
      <div className="relative bg-band text-band-ink transition-colors duration-500 before:pointer-events-none before:absolute before:inset-x-0 before:top-2 before:h-0.5 before:bg-band-ink/35">
        <Cartouche className="absolute top-0 left-1/2 z-10 h-14 w-20 -translate-x-1/2 -translate-y-1/2" />
        <p className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-1 px-4 pt-14 pb-9 text-center font-display text-lg font-semibold sm:px-8 sm:text-xl">
          <span>Biology sample, {PRESET_BANDS[preset].label}</span>
          <span>
            Reading grade {run.gradeBefore} <span aria-hidden="true">→</span>
            <span className="sr-only">to</span> {run.gradeAfter}
          </span>
          <span>Meaning check 3 of 3 kept</span>
        </p>
      </div>
    </section>
  );
}

function PresetPicker({
  legend,
  name,
  value,
  onChange,
  className,
}: {
  legend: string;
  name: string;
  value: DemoPreset;
  onChange: (p: DemoPreset) => void;
  className?: string;
}) {
  return (
    <fieldset className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <legend className="sr-only">{legend}</legend>
      {/* Visible twin of the legend, so this label lines up with the select's label. */}
      <span
        aria-hidden="true"
        className="font-display text-xs font-semibold tracking-[0.14em] uppercase"
      >
        {legend}
      </span>
      <div className="grid grid-cols-3 border-2 border-ink">
        {PRESETS.map((p) => {
          const checked = value === p.id;
          const band = PRESET_BANDS[p.id];
          return (
            <label
              key={p.id}
              title={p.hint}
              className={cn(
                "relative flex h-11 cursor-pointer items-center justify-center gap-2 border-ink px-2 text-base font-semibold transition-colors duration-200 not-first:border-l-2 has-focus-visible:outline-3 has-focus-visible:-outline-offset-6 has-focus-visible:outline-current",
                checked ? "" : "hover:bg-muted",
              )}
              style={checked ? { backgroundColor: band.band, color: band.ink } : undefined}
            >
              <input
                type="radio"
                name={name}
                value={p.id}
                checked={checked}
                onChange={() => onChange(p.id)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className="size-3 shrink-0 border border-current"
                style={{ backgroundColor: checked ? band.ink : band.band }}
              />
              {p.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/* ----------------------------------------------------------------- spread */

function Spread({
  preset,
  onPresetChange,
}: {
  preset: DemoPreset;
  onPresetChange: (p: DemoPreset) => void;
}) {
  const run = DEMO_RUNS[preset];
  const band = PRESET_BANDS[preset];
  const [answerOpen, setAnswerOpen] = React.useState(false);

  return (
    <section aria-labelledby="spread-title" className="border-t-2 border-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-xl flex-col gap-3">
            <h2
              id="spread-title"
              className="font-display text-4xl leading-tight font-semibold tracking-[-0.015em] sm:text-5xl"
            >
              One page, three ways to read it.
            </h2>
            <p className="text-lg leading-relaxed text-ink-soft">
              The same Biology page, rewritten live by LangURS for each reader. Switch the preset to
              compare.
            </p>
          </div>
          <PresetPicker
            legend="Show the rewrite for"
            name="spread-preset"
            value={preset}
            onChange={(p) => {
              setAnswerOpen(false);
              onPresetChange(p);
            }}
            className="w-full lg:w-[26rem]"
          />
        </div>

        {/* The open book: two pages on one gutter. */}
        <div className="grid grid-cols-1 border-2 border-ink md:grid-cols-2">
          <article
            aria-label="Original textbook page"
            className="flex flex-col gap-5 p-6 sm:p-10 md:border-r-2 md:border-ink"
          >
            <RunningHead left="Original page" right={`Grade ${run.gradeBefore}`} />
            <p className="text-justify text-[0.9375rem] leading-[1.45] text-ink-soft hyphens-auto">
              {DEMO_ORIGINAL}
            </p>
            <p className="mt-auto text-sm text-ink-soft">
              {run.sentenceBefore} words per sentence on average.
            </p>
          </article>

          <article
            aria-label={`Rewritten for ${band.label}`}
            className="flex flex-col gap-5 border-t-2 border-ink p-6 sm:p-10 md:border-t-0"
          >
            <RunningHead left={`Rewritten for ${band.label}`} right={`Grade ${run.gradeAfter}`} />
            <p
              className="px-4 py-3 font-display text-lg leading-snug font-semibold transition-colors duration-500"
              style={{ backgroundColor: band.band, color: band.ink }}
            >
              {run.keyIdea}.
            </p>
            <ul
              className={cn(
                "flex flex-col text-lg text-ink",
                preset === "dyslexia" &&
                  "gap-4 font-[family-name:var(--font-lexend)] leading-[1.9] tracking-[0.02em] [word-spacing:0.12em]",
                preset === "adhd" && "gap-3 leading-relaxed",
                preset === "esl" && "gap-3 leading-relaxed",
              )}
            >
              {run.chunks.slice(0, preset === "adhd" ? 5 : 4).map((chunk) => (
                <li key={chunk} className={cn(preset === "adhd" && "flex gap-3")}>
                  {preset === "adhd" ? (
                    <span aria-hidden="true" className="mt-[0.6em] size-2 shrink-0 bg-ink" />
                  ) : null}
                  <span>{chunk}</span>
                </li>
              ))}
            </ul>

            {preset === "esl" ? (
              <dl className="grid grid-cols-2 gap-x-6 gap-y-2 border-t border-rule pt-4 text-base">
                {run.glossary.map((g) => (
                  <div key={g.term} className="flex flex-col">
                    <dt className="font-semibold">{g.term}</dt>
                    <dd lang="es" className="text-ink-soft">
                      {g.homeTerm}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="border-t border-rule pt-4">
                <p className="text-base font-semibold">
                  Check yourself: {run.checkQuestion.question}
                </p>
                <button
                  type="button"
                  aria-expanded={answerOpen}
                  onClick={() => setAnswerOpen((v) => !v)}
                  className="mt-2 min-h-11 text-base font-semibold underline decoration-2 underline-offset-4 hover:decoration-band"
                >
                  {answerOpen ? "Hide answer" : "Show answer"}
                </button>
                {answerOpen ? (
                  <p className="mt-1 bg-muted px-2 py-1 text-base">{run.checkQuestion.answer}</p>
                ) : null}
              </div>
            )}
            <p className="mt-auto text-sm text-ink-soft">
              {run.sentenceAfter} words per sentence on average.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

function RunningHead({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-ink pb-2 font-display text-xs font-semibold tracking-[0.16em] uppercase">
      <span>{left}</span>
      <span className="tabular-nums">{right}</span>
    </div>
  );
}

/* ---------------------------------------------------------- meaning check */

function MeaningCheck({ preset }: { preset: DemoPreset }) {
  const run = DEMO_RUNS[preset];
  const band = PRESET_BANDS[preset];
  const kept = run.verification.filter((v) => v.status === "pass").length;

  return (
    <section aria-labelledby="check-title" className="border-t-2 border-ink bg-muted">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="flex flex-col gap-4 lg:sticky lg:top-8 lg:self-start">
          <h2
            id="check-title"
            className="font-display text-4xl leading-tight font-semibold tracking-[-0.015em] sm:text-5xl"
          >
            Proof the meaning was kept.
          </h2>
          <p className="text-lg leading-relaxed text-ink-soft">
            LangURS asks three questions about the original page, then answers them using only the
            rewrite. If an answer goes missing, you see it before you study.
          </p>
          <p className="font-display text-sm font-semibold tracking-[0.12em] uppercase">
            {kept} of {run.verification.length} kept · Biology, {band.label}
          </p>
        </div>

        <ol className="flex flex-col border-2 border-ink bg-stock">
          {run.verification.map((item) => (
            <li
              key={item.question}
              className="flex flex-col gap-4 p-6 not-first:border-t-2 not-first:border-ink sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <p className="font-display text-xl leading-snug font-semibold">{item.question}</p>
                <span
                  className="inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1 font-display text-xs font-bold tracking-[0.14em] uppercase transition-colors duration-500"
                  style={{ backgroundColor: band.band, color: band.ink }}
                >
                  <Check className="size-3.5" aria-hidden="true" />
                  {item.status === "pass" ? "Kept" : "Check"}
                </span>
              </div>
              <dl className="grid gap-4 text-base sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <dt className="font-display text-xs font-semibold tracking-[0.14em] text-ink-soft uppercase">
                    From the original
                  </dt>
                  <dd>{item.originalAnswer}</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="font-display text-xs font-semibold tracking-[0.14em] text-ink-soft uppercase">
                    From the rewrite
                  </dt>
                  <dd>{item.rewriteAnswer}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- back cover */

const LIMITS = [
  "Simplifying can still get things wrong, so the original is always one click away.",
  "Glossary translations are machine-made. Check key terms with a teacher.",
  "Readability scores are measured for English text only.",
  "One page at a time, not whole books.",
];

function BackCover() {
  return (
    <section
      aria-labelledby="back-title"
      className="flex flex-col bg-band text-band-ink transition-colors duration-500"
    >
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-20 sm:px-8 sm:py-24 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col items-start gap-6">
          <h2
            id="back-title"
            className="max-w-[14ch] font-display text-4xl leading-[1.02] font-semibold tracking-[-0.02em] sm:text-6xl"
          >
            Bring the page you're stuck on.
          </h2>
          <p className="max-w-[40ch] text-xl leading-relaxed">
            A rewrite takes about half a minute. No account, nothing to install.
          </p>
          <Button
            render={<Link href="/studio" />}
            nativeButton={false}
            size="lg"
            className="press hover:bg-stock hover:text-ink focus-visible:outline-band-ink"
          >
            Open the Studio
            <ArrowRight data-icon="inline-end" />
          </Button>
        </div>

        <div className="flex flex-col gap-4 border-t-2 border-current pt-6 lg:border-t-0 lg:border-l-2 lg:pt-0 lg:pl-10">
          <h3 className="font-display text-sm font-bold tracking-[0.16em] uppercase">
            What it can't do yet
          </h3>
          <ul className="flex flex-col gap-3 text-lg leading-snug">
            {LIMITS.map((limit) => (
              <li key={limit}>{limit}</li>
            ))}
          </ul>
        </div>
      </div>

      <footer className="bg-stock text-ink">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3">
            <Cartouche className="h-9 w-12" />
            <p className="font-display text-sm font-semibold tracking-[0.12em] uppercase">
              LangURS · Language, yours
            </p>
          </div>
          <p className="max-w-[60ch] text-sm text-ink-soft">
            Designed with dyslexia, ADHD and ESL needs in mind. A study aid, not a medical or
            diagnostic tool. Built for SLAY HACKS 2026.
          </p>
        </div>
      </footer>
    </section>
  );
}
