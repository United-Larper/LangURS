import { expect, mock, test } from "bun:test";

const env = {};
mock.module("cloudflare:workers", () => ({ env }));
const { createContext } = await import("../context");

async function context(headers = {}) {
  const requestHeaders = new Headers(headers);
  return createContext({
    context: { req: { header: (name) => requestHeaders.get(name) ?? undefined } },
  });
}

test("only a configured server can select the Workers AI binding", async () => {
  const binding = { run: async () => ({}) };
  Object.assign(env, { AI: binding, AI_PROVIDER: "", OPENAI_API_KEY: "", GEMINI_API_KEY: "" });
  expect((await context({ "x-ai-provider": "workers-ai" })).ai).toBeUndefined();
  expect(
    (await context({ "x-ai-provider": "workers-ai", "x-ai-api-key": "unrelated" })).ai,
  ).toBeUndefined();
  env.AI_PROVIDER = "workers-ai";
  const configured = await context();
  expect(configured.hasServerAi).toBe(true);
  expect(configured.ai).toMatchObject({ provider: "workers-ai", ai: binding });
});

test("BYOK accepts keyed providers and server configuration takes precedence", async () => {
  Object.assign(env, { AI_PROVIDER: "", OPENAI_API_KEY: "", GEMINI_API_KEY: "" });
  expect((await context({ "x-ai-provider": "gemini" })).ai).toBeUndefined();
  expect(
    (
      await context({
        "x-ai-provider": "gemini",
        "x-ai-api-key": "user-key",
        "x-ai-model": "user-model",
      })
    ).ai,
  ).toMatchObject({ provider: "gemini", apiKey: "user-key", model: "user-model" });
  expect((await context({ "x-ai-api-key": "user-key" })).ai).toMatchObject({
    provider: "openai",
    apiKey: "user-key",
  });
  Object.assign(env, {
    AI_PROVIDER: "openai",
    OPENAI_API_KEY: "server-key",
    AI_MODEL: "server-model",
  });
  expect(
    (await context({ "x-ai-provider": "gemini", "x-ai-api-key": "user-key" })).ai,
  ).toMatchObject({ provider: "openai", apiKey: "server-key", model: "server-model" });
});
