import { rewriteRouter } from "./rewrite";
import { publicProcedure, router } from "../index";

export const appRouter = router({
  rewrite: rewriteRouter,
  healthCheck: publicProcedure.query(() => {
    return "OK";
  }),
});
export type AppRouter = typeof appRouter;
