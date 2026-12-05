"use client";

import { Button } from "@LangURS/ui/components/button";
import { Skeleton } from "@LangURS/ui/components/skeleton";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import * as React from "react";

import { Cartouche } from "@/components/cartouche";
import { PRESET_BANDS } from "@/lib/preset-colors";
import { useTRPC } from "@/utils/trpc";

const SPINE_CLASS =
  "flex h-72 w-[4.5rem] flex-col items-center gap-2 overflow-hidden px-2 py-3 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out hover:-translate-y-1.5 focus-visible:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const EMPTY_SPINE_CLASS = "flex h-72 w-[4.5rem] border-2 border-dashed border-rule";

const SHELF_PLANK_CLASS = "mt-0 h-1.5 w-full bg-ink";

export default function HistoryPage() {
  const trpc = useTRPC();
  const historyQuery = useQuery({
    ...trpc.rewrite.listHistory.queryOptions(),
    retry: false,
  });

  const items = historyQuery.data ?? [];

  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-8">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Saved pages
          </h1>
          <p className="max-w-prose text-base text-ink-soft">
            Pages you rewrite are kept for this browser only. No account needed.
          </p>
        </div>
        <Button render={<Link href="/studio" />} nativeButton={false} size="lg">
          Rewrite a new page
        </Button>
      </div>

      <div className="mt-10">
        {historyQuery.isLoading ? (
          <>
            <ul role="list" className="flex flex-wrap items-end gap-3" aria-label="Saved pages">
              {Array.from({ length: 6 }).map((_, index) => (
                <li key={index}>
                  <Skeleton className={SPINE_CLASS} />
                </li>
              ))}
            </ul>
            <div aria-hidden="true" className={SHELF_PLANK_CLASS} />
          </>
        ) : historyQuery.isError ? (
          <p className="text-destructive">
            Couldn&apos;t load your saved pages. Check that the server is running, then reload.
          </p>
        ) : items.length === 0 ? (
          <>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
              <ul role="list" className="flex flex-wrap items-end gap-3" aria-label="Saved pages">
                <li aria-hidden="true">
                  <div className={EMPTY_SPINE_CLASS} />
                </li>
                <li aria-hidden="true">
                  <div className={EMPTY_SPINE_CLASS} />
                </li>
                <li aria-hidden="true">
                  <div className={EMPTY_SPINE_CLASS} />
                </li>
              </ul>
              <div className="flex flex-col gap-2 pb-4">
                <h2 className="font-display text-2xl font-semibold">Your shelf is empty</h2>
                <p className="max-w-prose text-base text-ink-soft">
                  Rewrite a textbook page in the Studio and it lands here as a book.
                </p>
                <Button
                  render={<Link href="/studio" />}
                  nativeButton={false}
                  className="mt-2 w-fit"
                >
                  Open the Studio
                </Button>
              </div>
            </div>
            <div aria-hidden="true" className={SHELF_PLANK_CLASS} />
          </>
        ) : (
          <>
            <ul role="list" className="flex flex-wrap items-end gap-3" aria-label="Saved pages">
              {items.map((item) => {
                const bands =
                  PRESET_BANDS[item.preset as keyof typeof PRESET_BANDS] ?? PRESET_BANDS.custom;
                const title = item.title || "Untitled page";
                const date = new Date(item.createdAt).toLocaleDateString();
                return (
                  <li key={item.id}>
                    <Link
                      href={`/studio?id=${encodeURIComponent(item.id)}`}
                      aria-label={`Open ${title}, ${bands.label}, saved ${date}`}
                      className={SPINE_CLASS}
                      style={{ backgroundColor: bands.band, color: bands.ink }}
                    >
                      <span aria-hidden="true">
                        <Cartouche className="h-7 w-10" />
                      </span>
                      <span aria-hidden="true" className="h-px w-full bg-current opacity-40" />
                      <span
                        className="min-h-0 flex-1 overflow-hidden font-display text-base font-semibold tracking-wide"
                        style={{ writingMode: "vertical-rl" }}
                      >
                        {title}
                      </span>
                      <span aria-hidden="true" className="h-px w-full bg-current opacity-40" />
                      <span className="flex flex-col items-center gap-1 pb-1 text-center">
                        <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em]">
                          {bands.label}
                        </span>
                        <span className="text-[0.6875rem]">{date}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div aria-hidden="true" className={SHELF_PLANK_CLASS} />
          </>
        )}
      </div>
    </main>
  );
}
