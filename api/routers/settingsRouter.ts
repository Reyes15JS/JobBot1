import { z } from "zod";
import { createRouter, publicQuery, adminQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { botSettings } from "../../db/schema";
import { eq } from "drizzle-orm";

export const settingsRouter = createRouter({
  list: publicQuery.query(async () => {
    const db = getDb();
    const settings = await db.select().from(botSettings);
    return settings;
  }),

  get: publicQuery
    .input(z.object({ key: z.string() }))
    .query(async ({ input }) => {
      const db = getDb();
      const setting = await db
        .select()
        .from(botSettings)
        .where(eq(botSettings.key, input.key))
        .limit(1);
      return setting[0] || null;
    }),

  update: adminQuery
    .input(z.object({
      key: z.string(),
      value: z.string(),
    }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .insert(botSettings)
        .values({ key: input.key, value: input.value })
        .onDuplicateKeyUpdate({ set: { value: input.value, updatedAt: new Date() } });
      return { success: true };
    }),

  updateBatch: adminQuery
    .input(z.array(z.object({
      key: z.string(),
      value: z.string(),
    })))
    .mutation(async ({ input }) => {
      const db = getDb();
      for (const item of input) {
        await db
          .insert(botSettings)
          .values({ key: item.key, value: item.value })
          .onDuplicateKeyUpdate({ set: { value: item.value, updatedAt: new Date() } });
      }
      return { success: true };
    }),
});
