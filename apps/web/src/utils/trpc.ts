import type { AppRouter } from "@LangURS/api/routers/index";
import { environmentManager, QueryCache, QueryClient } from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { createTRPCContext } from "@trpc/tanstack-react-query";
import { toast } from "sonner";

import { buildByokHeaders, getOrCreateSessionId } from "@/lib/rewriter-types";

export const { TRPCProvider, useTRPC, useTRPCClient } = createTRPCContext<AppRouter>();

function makeQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        toast.error(error.message, {
          action: {
            label: "retry",
            onClick: () => {
              query.invalidate();
            },
          },
        });
      },
    }),
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient() {
  if (environmentManager.isServer()) {
    return makeQueryClient();
  }

  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}

export function makeTRPCClient() {
  const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL ?? "http://localhost:3000";
  return createTRPCClient<AppRouter>({
    links: [
      httpBatchLink({
        url: `${serverUrl.replace(/\/$/, "")}/trpc`,
        // Backstop so a stalled AI provider can never leave the stepper spinning forever.
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            signal: init?.signal
              ? AbortSignal.any([init.signal, AbortSignal.timeout(120_000)])
              : AbortSignal.timeout(120_000),
          }),
        headers: () => ({
          "x-session-id": getOrCreateSessionId(),
          ...buildByokHeaders(),
        }),
      }),
    ],
  });
}
