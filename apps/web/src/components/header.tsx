"use client";

import { useQuery } from "@tanstack/react-query";
import { cn } from "@LangURS/ui/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useTRPC } from "@/utils/trpc";

import { AiSettingsDialog } from "./ai-settings-dialog";
import { Cartouche } from "./cartouche";
import { ModeToggle } from "./mode-toggle";

const NAV = [
  { href: "/studio", label: "Studio", longLabel: "Studio" },
  { href: "/history", label: "Saved", longLabel: "Saved pages" },
] as const;

/** On the band, controls are outlined in the band's own ink. */
export const BAND_CONTROL =
  "border-band-ink/45 bg-transparent text-band-ink hover:bg-band-ink hover:text-band aria-expanded:bg-band-ink aria-expanded:text-band dark:border-band-ink/45 dark:bg-transparent dark:hover:bg-band-ink focus-visible:outline-band-ink";

export default function Header() {
  const pathname = usePathname();
  const trpc = useTRPC();
  const capabilities = useQuery({
    ...trpc.rewrite.capabilities.queryOptions(),
    retry: false,
  });

  // On the Index the header is the top band of the cover, at cover weight.
  const cover = pathname === "/";
  const hasServerAi = capabilities.data?.hasServerAi ?? false;
  const serverProvider = capabilities.data?.provider ?? "local";

  return (
    <header
      className={cn(
        "relative bg-band text-band-ink transition-colors duration-500",
        cover &&
          "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-2 after:h-0.5 after:bg-band-ink/35",
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 min-[360px]:px-4 sm:gap-3 sm:px-8",
          cover ? "h-24 lg:h-36" : "h-[4.5rem]",
        )}
      >
        <div className="flex min-w-0 items-center gap-1 sm:gap-10">
          <Link
            href="/"
            className="flex items-center gap-3 focus-visible:outline-band-ink"
            aria-label="LangURS home"
          >
            <Cartouche
              className={cover ? "h-12 w-16 lg:h-16 lg:w-24" : "h-9 w-12 sm:h-10 sm:w-14"}
            />
            <span
              className={cn(
                "hidden font-display font-semibold tracking-[0.16em] uppercase sm:inline",
                cover ? "text-xl lg:text-3xl" : "text-lg",
              )}
            >
              Lang<span className="font-bold">urs</span>
            </span>
          </Link>

          <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
            {NAV.map((item) => {
              const current = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className={`flex h-11 items-center px-1.5 font-display text-[0.8125rem] font-semibold tracking-[0.14em] uppercase decoration-2 underline-offset-[0.45em] hover:underline focus-visible:outline-band-ink sm:px-3 ${
                    current ? "underline" : ""
                  }`}
                >
                  <span className="sm:hidden">{item.label}</span>
                  <span className="hidden sm:inline">{item.longLabel}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <AiSettingsDialog
            hasServerAi={hasServerAi}
            serverProvider={serverProvider}
            triggerClassName={BAND_CONTROL}
            onSettingsChanged={() => {
              void capabilities.refetch();
            }}
          />
          <ModeToggle className={BAND_CONTROL} />
        </div>
      </div>
    </header>
  );
}
