import { authRouter } from "./auth-router";
import { createRouter, publicQuery } from "./middleware";
import { cvRouter } from "./routers/cvRouter";
import { jobRouter } from "./routers/jobRouter";
import { whatsappRouter } from "./routers/whatsappRouter";
import { dashboardRouter } from "./routers/dashboardRouter";
import { settingsRouter } from "./routers/settingsRouter";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  cv: cvRouter,
  job: jobRouter,
  whatsapp: whatsappRouter,
  dashboard: dashboardRouter,
  settings: settingsRouter,
});

export type AppRouter = typeof appRouter;
