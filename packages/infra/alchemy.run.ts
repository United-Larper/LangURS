import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import "varlock/auto-load";

export const db = Cloudflare.D1.Database("database", {
  migrations: "../../packages/db/src/migrations",
});

export const server = Cloudflare.Worker("server", {
  main: "../../apps/server/src/index.ts",
  compatibility: {
    flags: ["nodejs_compat"],
  },
  env: {
    DB: db,
    AI: Cloudflare.Workers.AI(),
    CORS_ORIGIN: Config.String("CORS_ORIGIN"),
    AI_PROVIDER: Config.String("AI_PROVIDER").pipe(Config.withDefault("")),
    AI_MODEL: Config.String("AI_MODEL").pipe(Config.withDefault("")),
    OPENAI_API_KEY: Config.Redacted("OPENAI_API_KEY").pipe(Config.withDefault(Redacted.make(""))),
    GEMINI_API_KEY: Config.Redacted("GEMINI_API_KEY").pipe(Config.withDefault(Redacted.make(""))),
  },
  dev: {
    port: 3000,
  },
});

export type ServerEnv = Cloudflare.InferEnv<typeof server>;

export default Alchemy.Stack(
  "LangURS",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const serverWorker = yield* server;
    const webWorker = yield* Cloudflare.Website.Nextjs("web", {
      rootDir: "../../apps/web",
      // Rebuild shared workspace dependencies until Alchemy has a workspace-aware default memo.
      memo: { include: ["**/*", "../../packages/ui/src/**"], lockfile: true },
      openNext: { buildCommand: "bun run build" },
      compatibility: {
        flags: ["nodejs_compat", "global_fetch_strictly_public"],
      },
      env: {
        IMAGES: Cloudflare.Images.Images(),
        NEXT_PUBLIC_SERVER_URL: serverWorker.url.as<string>(),
      },
      dev: {
        mode: "hmr",
        port: 3001,
      },
    });

    return {
      web: webWorker.url,
      server: serverWorker.url,
    };
  }),
);
