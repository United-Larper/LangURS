import type { Database } from "@LangURS/db";
import type { AiConfig } from "./lib/provider";

export type Context = { db: Database; sessionId: string; ai?: AiConfig; hasServerAi?: boolean };
