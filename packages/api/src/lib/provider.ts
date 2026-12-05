import { z } from "zod";

export type AiProvider = "openai" | "gemini" | "workers-ai";
export type AiConfig = {
  provider: AiProvider;
  apiKey?: string;
  model?: string;
  ai?: {
    run: (model: string, input: unknown, options?: { signal?: AbortSignal }) => Promise<unknown>;
  };
};
const openAiResponse = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1),
});
const geminiResponse = z.object({
  candidates: z
    .array(
      z.object({ content: z.object({ parts: z.array(z.object({ text: z.string() })).min(1) }) }),
    )
    .min(1),
});

export class AiTimeoutError extends Error {
  constructor() {
    super("AI provider timed out");
    this.name = "AiTimeoutError";
  }
}

async function withTimeout<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  deadline?: AbortSignal,
): Promise<T> {
  const timeout = AbortSignal.timeout(25000);
  const signal = deadline ? AbortSignal.any([deadline, timeout]) : timeout;
  if (signal.aborted) throw new AiTimeoutError();
  let onAbort: (() => void) | undefined;
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(new AiTimeoutError());
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    return await Promise.race([operation(signal), aborted]);
  } catch (error) {
    if (signal.aborted) throw new AiTimeoutError();
    throw error;
  } finally {
    if (onAbort) signal.removeEventListener("abort", onAbort);
  }
}

export async function generate(
  config: AiConfig,
  prompt: string,
  schema?: z.ZodType,
  deadline?: AbortSignal,
): Promise<string> {
  if (config.provider === "workers-ai") {
    if (!config.ai) throw new Error("Workers AI is not configured");
    const ai = config.ai;
    const raw = await withTimeout(
      (signal) =>
        ai.run(
          config.model || "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
          {
            messages: [{ role: "user", content: prompt }],
            max_tokens: 2048,
            response_format: schema
              ? { type: "json_schema", json_schema: z.toJSONSchema(schema, { target: "draft-7" }) }
              : { type: "json_object" },
          },
          { signal },
        ),
      deadline,
    );
    const result = z
      .union([
        openAiResponse,
        z.object({ response: z.union([z.string(), z.record(z.string(), z.unknown())]) }),
      ])
      .parse(raw);
    if ("choices" in result) return result.choices[0]!.message.content;
    return typeof result.response === "string" ? result.response : JSON.stringify(result.response);
  }
  if (!config.apiKey) throw new Error("Missing AI API key");
  const model =
    config.model || (config.provider === "openai" ? "gpt-4o-mini" : "gemini-flash-latest");
  const url =
    config.provider === "openai"
      ? "https://api.openai.com/v1/chat/completions"
      : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (config.provider === "openai") headers.authorization = `Bearer ${config.apiKey}`;
  else headers["x-goog-api-key"] = config.apiKey;
  const body =
    config.provider === "openai"
      ? {
          model,
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
        }
      : {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        };
  const data: unknown = await withTimeout(async (signal) => {
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal,
    });
    if (!response.ok) throw new Error(`AI provider returned ${response.status}`);
    return response.json();
  }, deadline);
  return config.provider === "openai"
    ? openAiResponse.parse(data).choices[0]!.message.content
    : geminiResponse.parse(data).candidates[0]!.content.parts[0]!.text;
}
export function parseJson(value: string): unknown {
  return JSON.parse(
    value
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, ""),
  );
}

export async function extractImageText(
  input: { imageDataUrl: string; mimeType: string },
  config?: AiConfig,
): Promise<{ ok: boolean; text: string; requiresClientOcr: boolean; provider: string }> {
  const fallback = { ok: false, text: "", requiresClientOcr: true, provider: "local" };
  if (!config?.apiKey || config.provider === "workers-ai") return fallback;
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(
    input.imageDataUrl,
  );
  if (!match || match[1] !== input.mimeType) return fallback;
  try {
    const openai = config.provider === "openai";
    const model = config.model || (openai ? "gpt-4o-mini" : "gemini-flash-latest");
    const url = openai
      ? "https://api.openai.com/v1/chat/completions"
      : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (openai) headers.authorization = `Bearer ${config.apiKey}`;
    else headers["x-goog-api-key"] = config.apiKey;
    const prompt =
      "Transcribe all visible textbook text exactly. Return only the transcribed text.";
    const body = openai
      ? {
          model,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                { type: "image_url", image_url: { url: input.imageDataUrl } },
              ],
            },
          ],
        }
      : {
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: input.mimeType, data: match[2] } },
              ],
            },
          ],
        };
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) return fallback;
    const data: unknown = await response.json();
    const text = (
      openai
        ? openAiResponse.parse(data).choices[0]!.message.content
        : geminiResponse.parse(data).candidates[0]!.content.parts[0]!.text
    ).trim();
    return text
      ? { ok: true, text, requiresClientOcr: false, provider: config.provider }
      : fallback;
  } catch {
    return fallback;
  }
}
