import { Skeleton } from "@LangURS/ui/components/skeleton";
import * as React from "react";

import { LangursApp } from "@/components/langurs-app";

export default function StudioPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-8 sm:px-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <LangursApp />
    </React.Suspense>
  );
}
