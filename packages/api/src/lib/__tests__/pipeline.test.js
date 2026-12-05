import { describe, expect, test } from "bun:test";
import { chunkText } from "../chunker";
import { processPassage } from "../pipeline";
import { extractImageText } from "../provider";
import { readability } from "../readability";
import { processInputSchema } from "../../schemas/rewrite";

describe("text processing", () => {
  test("rejects empty passages", () =>
    expect(
      processInputSchema.safeParse({
        text: " ",
        sourceType: "text",
        preset: "adhd",
        level: "simple",
        language: "en",
      }).success,
    ).toBe(false));
  test("computes readability for empty and short text", () => {
    expect(readability("").wordCount).toBe(0);
    expect(readability("Cats sleep. Dogs run.").wordCount).toBe(4);
    expect(readability("Cats sleep. Dogs run.").averageSentenceLength).toBe(2);
  });
  test("preserves words across bounded chunks", () => {
    const source = Array.from({ length: 380 }, (_, i) => `word${i}`).join(" ");
    const chunks = chunkText(source);
    expect(chunks.join(" ")).toBe(source);
    expect(chunks.every((chunk) => chunk.split(" ").length <= 180)).toBe(true);
  });
  test("fallback retains the source and does not claim verification", async () => {
    const text = "Photosynthesis turns sunlight into stored energy. Plants release oxygen.";
    const result = await processPassage({
      text,
      sourceType: "text",
      preset: "adhd",
      level: "simple",
      language: "en",
    });
    expect(result.mode).toBe("demo-fallback");
    expect(result.sections.flatMap((s) => s.chunks).join(" ")).toBe(text);
    expect(result.sections[0]?.keyIdea).toBeTruthy();
    expect(result.verification.status).toBe("skipped");
  });
  test("OCR without credentials asks for client OCR", async () => {
    expect(
      await extractImageText({ imageDataUrl: "data:image/png;base64,AA==", mimeType: "image/png" }),
    ).toEqual({ ok: false, text: "", requiresClientOcr: true, provider: "local" });
  });
});

test("verification answers are requested without the original answers", async () => {
  const { verify } = await import("../verification");
  const prompts = [];
  const originalFetch = globalThis.fetch;
  const responses = [
    {
      questions: [1, 2, 3].map((i) => ({
        question: `Question ${i}?`,
        answer: `secret-answer-${i}`,
      })),
    },
    { answers: ["one", "two", "three"] },
    ...[1, 2, 3].map(() => ({ status: "pass", reason: "matches" })),
  ];
  globalThis.fetch = async (_url, options) => {
    prompts.push(JSON.parse(options.body).messages[0].content);
    return new Response(
      JSON.stringify({ choices: [{ message: { content: JSON.stringify(responses.shift()) } }] }),
      { status: 200 },
    );
  };
  try {
    const result = await verify("original", "rewritten only", {
      provider: "openai",
      apiKey: "test",
    });
    expect(result.status).toBe("pass");
    expect(prompts[1]).toContain("rewritten only");
    expect(prompts[1]).not.toContain("secret-answer");
    expect(prompts[1]).not.toContain("original");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("provider errors report the reason and preserve input metadata", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("unauthorized", { status: 401 });
  try {
    const input = {
      title: "Cells",
      text: "Cells contain specialized structures.",
      sourceType: "pdf",
      preset: "esl",
      level: "middle",
      language: "fr",
    };
    const result = await processPassage(input, { provider: "openai", apiKey: "bad-key" });
    expect(result.fallbackReason).toBe("AI provider returned 401");
    expect(result.warnings).toEqual(["Section 1: AI provider returned 401"]);
    expect(result.glossary).toEqual([]);
    expect(result).toMatchObject({
      title: input.title,
      sourceType: input.sourceType,
      preset: input.preset,
      level: input.level,
      language: input.language,
    });
    const { processedPassageSchema } = await import("../../schemas/rewrite");
    expect(processedPassageSchema.parse(JSON.parse(JSON.stringify(result)))).toMatchObject({
      title: input.title,
      fallbackReason: result.fallbackReason,
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("per-section failure keeps successful AI sections and bounds concurrent requests", async () => {
  const text = Array.from({ length: 740 }, (_, i) => `word${i}`).join(" ");
  let active = 0;
  let maxActive = 0;
  let calls = 0;
  const ai = {
    run: async (_model, request) => {
      active++;
      maxActive = Math.max(maxActive, active);
      const number = calls++;
      await Promise.resolve();
      active--;
      if (number === 1) throw new Error("network failure");
      expect(request.response_format.type).toBe("json_schema");
      return {
        response: {
          keyIdea: `idea ${number}`,
          chunks: [`rewritten ${number}`],
          checkQuestion: { question: "Why?", answer: "Because." },
          glossary: [
            {
              term: "term",
              simpleEnglish: "meaning",
              homeTerm: "term",
              homeExplanation: "meaning",
            },
          ],
        },
      };
    },
  };
  const result = await processPassage(
    {
      text,
      sourceType: "text",
      preset: "adhd",
      level: "simple",
      language: "en",
      includeVerification: false,
    },
    { provider: "workers-ai", ai },
  );
  expect(result.sections).toHaveLength(5);
  expect(maxActive).toBe(3);
  expect(result.sections[0].chunks).toEqual(["rewritten 0."]);
  expect(result.sections[1].chunks.join(" ")).toBe(result.sections[1].originalSection);
  expect(result.sections[2].chunks).toEqual(["rewritten 2."]);
  expect(result.mode).toBe("demo-fallback");
  expect(result.fallbackReason).toBe("AI provider unavailable");
  expect(result.glossary).toEqual([]);
});

test("duplicate section questions are dropped without changing other section content", async () => {
  const prompts = [];
  const ai = {
    run: async (_model, request) => {
      prompts.push(request.messages[0].content);
      return {
        response: {
          keyIdea: "idea",
          chunks: ["rewritten"],
          checkQuestion: {
            question: prompts.length === 1 ? "What happens here?" : " WHAT happens here! ",
            answer: "An answer",
          },
          glossary: [],
        },
      };
    },
  };
  const text = Array.from({ length: 200 }, (_, i) => `word${i}`).join(" ");
  const result = await processPassage(
    {
      text,
      sourceType: "text",
      preset: "adhd",
      level: "simple",
      language: "en",
      includeVerification: false,
    },
    { provider: "workers-ai", ai },
  );
  expect(result.sections).toHaveLength(2);
  expect(result.sections[0].checkQuestion.question).toBe("What happens here?");
  expect(result.sections[1].checkQuestion).toEqual({ question: "", answer: "" });
  expect(result.sections[1].chunks).toEqual(["rewritten."]);
  expect(
    prompts.every((prompt) => prompt.includes("distinct from questions for other sections")),
  ).toBe(true);
});

test("Workers AI object responses work for all verification stages", async () => {
  const { verify } = await import("../verification");
  const responses = [
    { questions: [1, 2, 3].map((i) => ({ question: `Question ${i}?`, answer: `Answer ${i}` })) },
    { answers: ["Answer 1", "Answer 2", "Answer 3"] },
    ...[1, 2, 3].map(() => ({ status: "pass", reason: "matches" })),
  ];
  const prompts = [];
  const ai = {
    run: async (model, request) => {
      expect(model).toBe("@cf/meta/llama-3.3-70b-instruct-fp8-fast");
      expect(request.response_format.type).toBe("json_schema");
      prompts.push(request.messages[0].content);
      return { response: responses.shift() };
    },
  };
  const result = await verify("original passage", "rewrite passage", {
    provider: "workers-ai",
    ai,
  });
  expect(result.status).toBe("pass");
  expect(prompts[1]).not.toContain("Answer 1");
  expect(prompts[1]).not.toContain("original passage");
});

test("Workers AI accepts the captured chat completion response", async () => {
  const { generate, parseJson } = await import("../provider");
  const response = {
    id: "test-id",
    object: "chat.completion",
    model: "@cf/meta/llama-3.3-70b-json",
    choices: [{ message: { content: '{"keyIdea":"Plants use light"}' } }],
  };
  const result = await generate(
    { provider: "workers-ai", ai: { run: async () => response } },
    "Return JSON",
  );
  expect(parseJson(result)).toEqual({ keyIdea: "Plants use light" });
});

test("fallback retains a long sentence as a whole chunk", async () => {
  const text =
    "Photosynthesis is a complex biochemical process through which plants and other organisms convert light energy into chemical energy that can be stored and used later.";
  const result = await processPassage({
    text,
    sourceType: "text",
    preset: "dyslexia",
    level: "simple",
    language: "en",
  });
  expect(result.sections[0].chunks).toEqual([text]);
});

test("glossary prompt specifies the full target language and English behavior", async () => {
  const prompts = [];
  const ai = {
    run: async (_model, request) => {
      prompts.push(request.messages[0].content);
      return {
        response: {
          keyIdea: "idea",
          chunks: ["text"],
          checkQuestion: { question: "Why?", answer: "Yes." },
          glossary: [],
        },
      };
    },
  };
  for (const language of ["es", "zh", "fr", "en"]) {
    await processPassage(
      {
        text: "Test sentence.",
        sourceType: "text",
        preset: "esl",
        level: "simple",
        language,
        includeVerification: false,
      },
      { provider: "workers-ai", ai },
    );
  }
  expect(prompts[0]).toContain("homeTerm to the term translated into Spanish");
  expect(prompts[1]).toContain("written in Simplified Chinese");
  expect(prompts[2]).toContain("written in French");
  expect(prompts[3]).toContain("homeTerm equal to term and set homeExplanation to an empty string");
});

test("tRPC errors never expose stacks", async () => {
  const { fetchRequestHandler } = await import("@trpc/server/adapters/fetch");
  const { router, publicProcedure } = await import("../../index");
  const app = router({
    fail: publicProcedure.query(() => {
      throw new Error("failure");
    }),
  });
  const response = await fetchRequestHandler({
    endpoint: "/trpc",
    req: new Request("http://localhost/trpc/fail"),
    router: app,
    createContext: () => ({ db: {}, sessionId: "test" }),
  });
  const data = await response.json();
  expect(data.error.data.stack).toBeUndefined();
});

test("nested model chunks are joined and leading markdown is removed", async () => {
  const ai = {
    run: async () => ({
      choices: [
        {
          message: {
            content: JSON.stringify({
              keyIdea: "idea",
              chunks: [["> First sentence.", "Second sentence."], "- Third sentence."],
              checkQuestion: { question: "Why?", answer: "Yes." },
              glossary: [],
            }),
          },
        },
      ],
    }),
  };
  const result = await processPassage(
    {
      text: "Original sentence.",
      sourceType: "text",
      preset: "custom",
      level: "simple",
      language: "en",
      includeVerification: false,
    },
    { provider: "workers-ai", ai },
  );
  expect(result.mode).toBe("ai");
  expect(result.sections[0].chunks).toEqual([
    "First sentence. Second sentence.",
    "Third sentence.",
  ]);
});

test("repair keeps an improved rewrite and compares the same original questions", async () => {
  const calls = [];
  let rewriteCalls = 0;
  let answerCalls = 0;
  let compareCalls = 0;
  const ai = {
    run: async (_model, request) => {
      const prompt = request.messages[0].content;
      calls.push(prompt);
      let response;
      if (prompt.startsWith("For dyslexia")) {
        rewriteCalls++;
        response = {
          keyIdea: "idea",
          chunks: [rewriteCalls === 1 ? "Plants use light" : "Plants use light and release oxygen"],
          checkQuestion: { question: "What?", answer: "Light" },
          glossary: [],
        };
      } else if (prompt.startsWith("Generate exactly")) {
        response = {
          questions: [1, 2, 3].map((i) => ({ question: `Question ${i}?`, answer: `Fact ${i}` })),
        };
      } else if (prompt.startsWith("Answer each")) {
        answerCalls++;
        response = {
          answers:
            answerCalls === 1 ? ["missing", "Fact 2", "Fact 3"] : ["Fact 1", "Fact 2", "Fact 3"],
        };
      } else {
        compareCalls++;
        response = {
          status: prompt.includes('Actual: "missing"') ? "fail" : "pass",
          reason: "checked",
        };
      }
      return { response };
    },
  };
  const result = await processPassage(
    {
      text: "Plants use light and release oxygen.",
      sourceType: "text",
      preset: "dyslexia",
      level: "simple",
      language: "en",
    },
    { provider: "workers-ai", ai },
  );
  expect(result.verification.initial).toEqual({ passedCount: 2, totalCount: 3, status: "partial" });
  expect(result.verification.status).toBe("pass");
  expect(result.verification.passedCount).toBe(3);
  expect(result.sections[0].chunks).toEqual(["Plants use light and release oxygen."]);
  expect(rewriteCalls).toBe(2);
  expect(calls.filter((prompt) => prompt.startsWith("Generate exactly"))).toHaveLength(1);
  expect(compareCalls).toBe(6);
  expect(calls.find((prompt) => prompt.includes("Missed facts"))).toContain("Fact 1");
  const comparisons = calls.filter((prompt) => prompt.startsWith("Judge only"));
  expect(comparisons[0]).toContain('Expected: "Fact 1"');
  expect(comparisons[0]).not.toContain("Fact 2");
});

test("a worse repair is discarded and the original verification remains visible", async () => {
  let rewrites = 0;
  let answerRound = 0;
  const ai = {
    run: async (_model, request) => {
      const prompt = request.messages[0].content;
      if (prompt.startsWith("For dyslexia"))
        return {
          response: {
            keyIdea: "idea",
            chunks: [++rewrites === 1 ? "First version" : "Worse version"],
            checkQuestion: { question: "What?", answer: "Fact" },
            glossary: [],
          },
        };
      if (prompt.startsWith("Generate exactly"))
        return {
          response: { questions: [1, 2, 3].map((i) => ({ question: `Q${i}`, answer: `A${i}` })) },
        };
      if (prompt.startsWith("Answer each"))
        return {
          response: {
            answers:
              ++answerRound === 1 ? ["A1", "A2", "missing"] : ["missing", "missing", "missing"],
          },
        };
      return {
        response: {
          status: prompt.includes('Actual: "missing"') ? "fail" : "pass",
          reason: "checked",
        },
      };
    },
  };
  const result = await processPassage(
    { text: "Original.", sourceType: "text", preset: "custom", level: "simple", language: "en" },
    { provider: "workers-ai", ai },
  );
  expect(result.sections[0].chunks).toEqual(["First version."]);
  expect(result.verification.passedCount).toBe(2);
  expect(result.verification.initial.passedCount).toBe(2);
});

test("a stalled Workers AI call respects a deadline and receives its abort signal", async () => {
  const { generate } = await import("../provider");
  let bindingSignal;
  const ai = {
    run: (_model, _request, options) => {
      bindingSignal = options.signal;
      return new Promise(() => {});
    },
  };
  await expect(
    generate({ provider: "workers-ai", ai }, "test", undefined, AbortSignal.timeout(20)),
  ).rejects.toThrow("AI provider timed out");
  expect(bindingSignal.aborted).toBe(true);
});

test("a stalled rewrite returns a timed-out fallback within the overall deadline", async () => {
  let calls = 0;
  const ai = {
    run: () => {
      calls++;
      return new Promise(() => {});
    },
  };
  const text = Array.from({ length: 740 }, (_, i) => `word${i}`).join(" ");
  const result = await processPassage(
    { text, sourceType: "text", preset: "custom", level: "simple", language: "en" },
    { provider: "workers-ai", ai },
    AbortSignal.timeout(20),
  );
  expect(calls).toBe(3);
  expect(result.mode).toBe("demo-fallback");
  expect(result.fallbackReason).toBe("AI provider timed out");
  expect(result.sections.flatMap((section) => section.chunks).join(" ")).toBe(text);
  expect(result.verification.status).toBe("skipped");
  expect(result.warnings).toContain("Meaning check timed out");
});

test("a stalled meaning check retains the successful rewrite", async () => {
  const ai = {
    run: (_model, request) =>
      request.messages[0].content.startsWith("For dyslexia")
        ? Promise.resolve({
            response: {
              keyIdea: "idea",
              chunks: ["Clear sentence"],
              checkQuestion: { question: "Why?", answer: "Yes." },
              glossary: [],
            },
          })
        : new Promise(() => {}),
  };
  const result = await processPassage(
    {
      text: "Original sentence.",
      sourceType: "text",
      preset: "custom",
      level: "simple",
      language: "en",
    },
    { provider: "workers-ai", ai },
    AbortSignal.timeout(20),
  );
  expect(result.mode).toBe("ai");
  expect(result.sections[0].chunks).toEqual(["Clear sentence."]);
  expect(result.verification.status).toBe("skipped");
  expect(result.warnings).toContain("Meaning check timed out");
});

test("a stalled repair retains the original rewrite and verification", async () => {
  let rewrites = 0;
  const ai = {
    run: (_model, request) => {
      const prompt = request.messages[0].content;
      if (prompt.startsWith("For dyslexia")) {
        if (++rewrites > 1) return new Promise(() => {});
        return Promise.resolve({
          response: {
            keyIdea: "idea",
            chunks: ["First version"],
            checkQuestion: { question: "What?", answer: "Fact" },
            glossary: [],
          },
        });
      }
      if (prompt.startsWith("Generate exactly"))
        return Promise.resolve({
          response: { questions: [1, 2, 3].map((i) => ({ question: `Q${i}`, answer: `A${i}` })) },
        });
      if (prompt.startsWith("Answer each"))
        return Promise.resolve({ response: { answers: ["A1", "A2", "missing"] } });
      return Promise.resolve({
        response: {
          status: prompt.includes('Actual: "missing"') ? "fail" : "pass",
          reason: "checked",
        },
      });
    },
  };
  const result = await processPassage(
    { text: "Original.", sourceType: "text", preset: "custom", level: "simple", language: "en" },
    { provider: "workers-ai", ai },
    AbortSignal.timeout(30),
  );
  expect(result.sections[0].chunks).toEqual(["First version."]);
  expect(result.verification.passedCount).toBe(2);
  expect(result.warnings).toContain("Self-correction skipped to keep response time reasonable");
});
