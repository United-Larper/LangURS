import type { Context as ApiContext } from "@LangURS/api/context";
import type { AiConfig } from "@LangURS/api/lib/provider";
import type { Context as HonoContext } from "hono";
import { getDb } from "./services";
import { ENV } from "./env.server";

type AiEnv = {
  AI_PROVIDER?: string;
  AI_MODEL?: string;
  OPENAI_API_KEY?: string;
  GEMINI_API_KEY?: string;
  AI?: AiConfig["ai"];
};
export type CreateContextOptions = { context: HonoContext };
export async function createContext({ context }: CreateContextOptions): Promise<ApiContext> {
  const env = ENV as typeof ENV & AiEnv;
  const serverProvider = env.AI_PROVIDER;
  const serverKey = serverProvider === "gemini" ? env.GEMINI_API_KEY : env.OPENAI_API_KEY;
  const hasServerAi = !!(
    (serverProvider === "workers-ai" && env.AI) ||
    ((serverProvider === "openai" || serverProvider === "gemini") && serverKey)
  );
  const requestedProvider = context.req.header("x-ai-provider");
  const provider = hasServerAi
    ? serverProvider
    : (requestedProvider ?? (context.req.header("x-ai-api-key") ? "openai" : undefined));
  const key = hasServerAi ? serverKey : context.req.header("x-ai-api-key");
  const model = hasServerAi ? env.AI_MODEL : context.req.header("x-ai-model");
  const ai: AiConfig | undefined =
    provider === "workers-ai" && hasServerAi && env.AI
      ? { provider, model, ai: env.AI }
      : (provider === "openai" || provider === "gemini") && key
        ? { provider, apiKey: key, model }
        : undefined;
  const session = context.req.header("x-session-id");
  return {
    db: getDb(),
    sessionId: session && /^[a-zA-Z0-9_-]{16,128}$/.test(session) ? session : crypto.randomUUID(),
    ai,
    hasServerAi,
  };
}
