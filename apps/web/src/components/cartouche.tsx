import { cn } from "@LangURS/ui/lib/utils";

import { LangurLogo } from "./langur-logo";

/** The imprint oval: the langur mark set in a white cartouche, as on a paperback band. */
export function Cartouche({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[50%] border-2 border-[#161616] bg-white",
        className,
      )}
    >
      <LangurLogo className="h-[78%] w-auto" />
    </span>
  );
}
