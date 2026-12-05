import { cn } from "@LangURS/ui/lib/utils";

/** A paperback running head: tracked caps over a ruled line, label left, detail right. */
export function RunningHead({
  left,
  right,
  className,
  id,
}: {
  left: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-4 border-b border-ink pb-2 font-display text-xs font-semibold tracking-[0.16em] uppercase",
        className,
      )}
    >
      <span id={id}>{left}</span>
      {right ? <span className="tabular-nums">{right}</span> : null}
    </div>
  );
}
