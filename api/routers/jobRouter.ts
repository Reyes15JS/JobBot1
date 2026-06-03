import { z } from "zod";
import { createRouter, publicQuery, adminQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { jobs, jobSearches } from "../../db/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { runSearch } from "../services/jobSearch";

export const jobRouter = createRouter({
  list: publicQuery.input(
    z.object({
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(100).default(20),
      source: z.string().optional(),
      status: z.string().optional(),
      location: z.string().optional(),
      search: z.string().optional(),
    }).optional()
  ).query(async ({ input }) => {
    const db = getDb();
    const page = input?.page || 1;
    const limit = input?.limit || 20;
    const offset = (page - 1) * limit;

    const conditions = [];
    if (input?.source) {
      conditions.push(eq(jobs.source, input.source as "linkedin" | "indeed" | "computrabajo" | "bumeran" | "google_jobs"));
    }
    if (input?.status) {
      conditions.push(eq(jobs.status, input.status as "new" | "sent" | "dismissed"));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const items = await db
      .select()
      .from(jobs)
      .where(where)
      .orderBy(desc(jobs.relevanceScore))
      .limit(limit)
      .offset(offset);

    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(jobs)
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
    const job = await db
      .select()
      .from(jobs)
      .where(eq(jobs.id, input.id))
      .limit(1);

    return job[0] || null;
  }),

  updateStatus: adminQuery
    .input(z.object({ id: z.number(), status: z.enum(["new", "sent", "dismissed"]) }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(jobs)
        .set({ status: input.status })
        .where(eq(jobs.id, input.id));
      return { success: true };
    }),

  stats: publicQuery.query(async () => {
    const db = getDb();
    const total = await db.select({ count: sql<number>`count(*)` }).from(jobs);
    const bySource = await db
      .select({
        source: jobs.source,
        count: sql<number>`count(*)`,
      })
      .from(jobs)
      .groupBy(jobs.source);

    const byStatus = await db
      .select({
        status: jobs.status,
        count: sql<number>`count(*)`,
      })
      .from(jobs)
      .groupBy(jobs.status);

    return {
      total: total[0]?.count || 0,
      bySource,
      byStatus,
    };
  }),

  search: adminQuery
    .input(z.object({
      query: z.string().min(1),
      cvId: z.number().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = getDb();
      
      // Create search record
      const searchRecord = await db.insert(jobSearches).values({
        cvId: input.cvId || 0,
        query: input.query,
        locations: ["Toluca", "Metepec", "Lerma", "San Mateo Atenco"],
        status: "running",
      });

      const searchId = Number(searchRecord[0].insertId);

      try {
        const results = await runSearch(input.query);

        // Insert results
        for (const job of results) {
          await db.insert(jobs).values({
            searchId,
            title: job.title,
            company: job.company,
            location: job.location,
            description: job.description,
            requirements: job.requirements,
            salary: job.salary,
            jobType: job.jobType,
            source: job.source,
            sourceUrl: job.sourceUrl,
            postedAt: job.postedAt,
            relevanceScore: job.relevanceScore || 50,
          });
        }

        await db
          .update(jobSearches)
          .set({ status: "completed", totalResults: results.length, completedAt: new Date() })
          .where(eq(jobSearches.id, searchId));

        return { success: true, count: results.length, searchId };
      } catch (err) {
        await db
          .update(jobSearches)
          .set({ status: "error" })
          .where(eq(jobSearches.id, searchId));
        throw err;
      }
    }),
});
