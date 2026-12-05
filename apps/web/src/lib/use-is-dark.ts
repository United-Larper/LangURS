"use client";

import { useTheme } from "next-themes";
import * as React from "react";

/** Dark mode, but only after mount, so server and first client render agree. */
export function useIsDark() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return mounted && resolvedTheme === "dark";
}
