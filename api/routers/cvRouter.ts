import { z } from "zod";
import { createRouter, publicQuery, adminQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { cvs, botUsers } from "../../db/schema";
import { eq, desc, and, sql } from "drizzle-orm";

export const cvRouter = createRouter({
  list: publicQuery.input(
    z.object({
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(100).default(20),
      status: z.string().optional(),
      search: z.string().optional(),
    }).optional()
  ).query(async ({ input }) => {
    const db = getDb();
    const page = input?.page || 1;
    const limit = input?.limit || 20;
    const offset = (page - 1) * limit;

    const conditions = [];
    if (input?.status) {
      conditions.push(eq(cvs.status, input.status as "pending" | "processing" | "completed" | "error"));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const items = await db
      .select({
        id: cvs.id,
        botUserId: cvs.botUserId,
        fileName: cvs.fileName,
        fileType: cvs.fileType,
        status: cvs.status,
        parsedData: cvs.parsedData,
        createdAt: cvs.createdAt,
        updatedAt: cvs.updatedAt,
        userName: botUsers.name,
        userPhone: botUsers.phone,
      })
      .from(cvs)
      .leftJoin(botUsers, eq(cvs.botUserId, botUsers.id))
      .where(where)
      .orderBy(desc(cvs.createdAt))
      .limit(limit)
      .offset(offset);

    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(cvs)
      .where(where);

    return {
      items,
      total: countResult[0]?.count || 0,
      page,
      limit,
    };
  }),

  getById: publicQuery.input(z.object({ id: z.number() })).query(async ({ input }) => {
    const db = getDb();
    const cv = await db
      .select()
      .from(cvs)
      .where(eq(cvs.id, input.id))
      .limit(1);

    if (!cv[0]) return null;

    const user = await db
      .select()
      .from(botUsers)
      .where(eq(botUsers.id, cv[0].botUserId))
      .limit(1);

    return { ...cv[0], user: user[0] || null };
  }),

  stats: publicQuery.query(async () => {
    const db = getDb();
    const total = await db.select({ count: sql<number>`count(*)` }).from(cvs);
    const byStatus = await db
      .select({
        status: cvs.status,
        count: sql<number>`count(*)`,
      })
      .from(cvs)
      .groupBy(cvs.status);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(cvs)
      .where(sql`createdAt >= ${today}`);

    return {
      total: total[0]?.count || 0,
      byStatus,
      today: todayCount[0]?.count || 0,
    };
  }),

  delete: adminQuery.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    const db = getDb();
    await db.delete(cvs).where(eq(cvs.id, input.id));
    return { success: true };
  }),
});
