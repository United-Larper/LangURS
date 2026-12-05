import { initTRPC } from "@trpc/server";

import type { Context } from "./context";

export const t = initTRPC.context<Context>().create({ isDev: false });

export const router = t.router;

export const publicProcedure = t.procedure;
