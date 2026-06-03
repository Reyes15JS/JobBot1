import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { botUsers, cvs, jobs, whatsappMessages, jobSearches } from "../../db/schema";
import { sql, desc } from "drizzle-orm";

export const dashboardRouter = createRouter({
  overview: publicQuery.query(async () => {
    const db = getDb();

    const totalUsers = await db.select({ count: sql<number>`count(*)` }).from(botUsers);
    const totalCVs = await db.select({ count: sql<number>`count(*)` }).from(cvs);
    const totalJobs = await db.select({ count: sql<number>`count(*)` }).from(jobs);
    const totalSearches = await db.select({ count: sql<number>`count(*)` }).from(jobSearches);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeToday = await db
      .select({ count: sql<number>`count(distinct ${whatsappMessages.phone})` })
      .from(whatsappMessages)
      .where(sql`createdAt >= ${today}`);

    const cvsToday = await db
      .select({ count: sql<number>`count(*)` })
      .from(cvs)
      .where(sql`createdAt >= ${today}`);

    const jobsToday = await db
      .select({ count: sql<number>`count(*)` })
      .from(jobs)
      .where(sql`createdAt >= ${today}`);

    return {
      totalUsers: totalUsers[0]?.count || 0,
      totalCVs: totalCVs[0]?.count || 0,
      totalJobs: totalJobs[0]?.count || 0,
      totalSearches: totalSearches[0]?.count || 0,
      activeToday: activeToday[0]?.count || 0,
      cvsToday: cvsToday[0]?.count || 0,
      jobsToday: jobsToday[0]?.count || 0,
    };
  }),

  chartData: publicQuery.query(async () => {
    const db = getDb();

    // CVs processed per day (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const cvsByDay = await db
      .select({
        date: sql<string>`DATE(${cvs.createdAt})`,
        count: sql<number>`count(*)`,
      })
      .from(cvs)
      .where(sql`${cvs.createdAt} >= ${sevenDaysAgo}`)
      .groupBy(sql`DATE(${cvs.createdAt})`)
      .orderBy(sql`DATE(${cvs.createdAt})`);

    // Jobs by source
    const jobsBySource = await db
      .select({
        source: jobs.source,
        count: sql<number>`count(*)`,
      })
      .from(jobs)
      .groupBy(jobs.source);

    // Jobs by location
    const jobsByLocation = await db
      .select({
        location: jobs.location,
        count: sql<number>`count(*)`,
      })
      .from(jobs)
      .groupBy(jobs.location)
      .orderBy(desc(sql`count(*)`))
      .limit(10);

    // Messages per day (last 7 days)
    const messagesByDay = await db
      .select({
        date: sql<string>`DATE(${whatsappMessages.createdAt})`,
        count: sql<number>`count(*)`,
      })
      .from(whatsappMessages)
      .where(sql`${whatsappMessages.createdAt} >= ${sevenDaysAgo}`)
      .groupBy(sql`DATE(${whatsappMessages.createdAt})`)
      .orderBy(sql`DATE(${whatsappMessages.createdAt})`);

    return {
      cvsByDay,
      jobsBySource,
      jobsByLocation,
      messagesByDay,
    };
  }),

  activityFeed: publicQuery.query(async () => {
    const db = getDb();

    // Recent CVs
    const recentCVs = await db
      .select({
        id: cvs.id,
        type: sql<string>`'cv'`,
        title: cvs.fileName,
        status: cvs.status,
        phone: botUsers.phone,
        name: botUsers.name,
        createdAt: cvs.createdAt,
      })
      .from(cvs)
      .leftJoin(botUsers, sql`${cvs.botUserId} = ${botUsers.id}`)
      .orderBy(desc(cvs.createdAt))
      .limit(5);

    // Recent jobs found
    const recentJobs = await db
      .select({
        id: jobs.id,
        type: sql<string>`'job'`,
        title: jobs.title,
        status: jobs.status,
        source: jobs.source,
        company: jobs.company,
        createdAt: jobs.createdAt,
      })
      .from(jobs)
      .orderBy(desc(jobs.createdAt))
      .limit(5);

    // Recent messages
    const recentMessages = await db
      .select({
        id: whatsappMessages.id,
        type: sql<string>`'message'`,
        direction: whatsappMessages.direction,
        message: sql<string>`LEFT(${whatsappMessages.message}, 100)`,
        phone: whatsappMessages.phone,
        createdAt: whatsappMessages.createdAt,
      })
      .from(whatsappMessages)
      .orderBy(desc(whatsappMessages.createdAt))
      .limit(5);

    // Combine and sort by date
    const all = [
      ...recentCVs.map(cv => ({ ...cv, label: `CV recibido: ${cv.title}` })),
      ...recentJobs.map(job => ({ ...job, label: `Empleo encontrado: ${job.title} en ${job.source}` })),
      ...recentMessages.map(msg => ({ ...msg, label: msg.direction === "incoming" ? "Mensaje recibido" : "Mensaje enviado" })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 10);

    return all;
  }),
});
