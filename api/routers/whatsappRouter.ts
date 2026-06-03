import { z } from "zod";
import { createRouter, publicQuery, adminQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { whatsappMessages, botUsers, cvs, jobSearches, jobs } from "../../db/schema";
import { eq, desc, sql } from "drizzle-orm";
import { sendWhatsAppMessage, sendJobResults, sendWelcomeMessage } from "../services/whatsapp";
import { extractFromPDF, extractFromDOCX, parseWithAI } from "../services/cvParser";
import { runSearch } from "../services/jobSearch";
import { generateSearchQuery, scoreBatchJobs } from "../services/aiService";
import type { ParsedCV } from "../services/cvParser";
import type { JobResult } from "../services/jobSearch";

export const whatsappRouter = createRouter({
  // Public webhook endpoint for Twilio
  webhook: publicQuery
    .input(z.object({
      From: z.string(),
      Body: z.string().optional(),
      MediaUrl0: z.string().optional(),
      MediaContentType0: z.string().optional(),
      NumMedia: z.string().optional(),
      ProfileName: z.string().optional(),
      MessageSid: z.string(),
    }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const phone = input.From.replace("whatsapp:", "");
      const hasMedia = input.NumMedia && parseInt(input.NumMedia) > 0;
      const mediaUrl = input.MediaUrl0;

      // Save incoming message
      await db.insert(whatsappMessages).values({
        phone,
        message: input.Body || "",
        direction: "incoming",
        messageType: hasMedia ? "document" : "text",
        mediaUrl: mediaUrl || null,
        fileName: null,
        status: "received",
      });

      // Get or create bot user
      let user = await db
        .select()
        .from(botUsers)
        .where(eq(botUsers.phone, phone))
        .limit(1);

      if (!user[0]) {
        await db.insert(botUsers).values({
          phone,
          name: input.ProfileName || null,
          status: "active",
        });
        user = await db
          .select()
          .from(botUsers)
          .where(eq(botUsers.phone, phone))
          .limit(1);
      }

      const botUser = user[0];

      // Handle welcome command
      if (input.Body?.toLowerCase().includes("hola") || input.Body?.toLowerCase().includes("inicio") || input.Body?.toLowerCase().includes("start")) {
        await sendWelcomeMessage(phone);
        return { success: true, action: "welcome" };
      }

      // Handle CV document
      if (hasMedia && mediaUrl && botUser) {
        await sendWhatsAppMessage(phone, "Recibi tu CV. Dejame analizarlo y buscar empleos para ti... Esto tomara unos segundos.");

        try {
          // Download file from Twilio
          const fileResponse = await fetch(mediaUrl, {
            headers: {
              Authorization: `Basic ${Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64")}`,
            },
          });

          if (!fileResponse.ok) {
            throw new Error("Failed to download file from Twilio");
          }

          const fileBuffer = Buffer.from(await fileResponse.arrayBuffer());
          const contentType = input.MediaContentType0 || "";
          const fileType = contentType.includes("pdf") ? "pdf" : contentType.includes("word") || contentType.includes("document") ? "docx" : "pdf";
          const fileName = `cv_${phone}_${Date.now()}.${fileType}`;

          // Extract text
          let extractedText = "";
          if (fileType === "pdf") {
            extractedText = await extractFromPDF(fileBuffer);
          } else {
            extractedText = await extractFromDOCX(fileBuffer);
          }

          if (!extractedText || extractedText.length < 50) {
            await sendWhatsAppMessage(phone, "No pude leer el contenido de tu CV. Asegurate de enviar un archivo PDF o Word (.docx) con texto seleccionable.");
            return { success: false, error: "Empty extraction" };
          }

          // Save CV record
          const cvRecord = await db.insert(cvs).values({
            botUserId: botUser.id,
            fileName,
            fileUrl: mediaUrl,
            fileType: fileType as "pdf" | "docx",
            extractedText,
            status: "processing",
          });

          const cvId = Number(cvRecord[0].insertId);

          // Parse with AI
          const parsedCV: ParsedCV = await parseWithAI(extractedText);
          await db
            .update(cvs)
            .set({
              parsedData: parsedCV as unknown as Record<string, unknown>,
              status: "completed",
            })
            .where(eq(cvs.id, cvId));

          // Update user name if available
          if (parsedCV.name && !botUser.name) {
            await db
              .update(botUsers)
              .set({ name: parsedCV.name })
              .where(eq(botUsers.id, botUser.id));
          }

          // Send confirmation with extracted info
          const skillsPreview = parsedCV.skills.slice(0, 5).join(", ");
          await sendWhatsAppMessage(
            phone,
            `CV Analizado\n\n` +
            `${parsedCV.name || "Candidato"}\n` +
            `${parsedCV.careerTitle || "Profesional"}\n` +
            `Habilidades: ${skillsPreview}${parsedCV.skills.length > 5 ? "..." : ""}\n\n` +
            `Buscando empleos ahora...`
          );

          // Generate search query and search
          const searchQuery = await generateSearchQuery(parsedCV);

          const searchRecord = await db.insert(jobSearches).values({
            cvId,
            query: searchQuery,
            locations: ["Toluca", "Metepec", "Lerma", "San Mateo Atenco"],
            status: "running",
          });

          const searchId = Number(searchRecord[0].insertId);

          // Run job search
          const searchResults: JobResult[] = await runSearch(searchQuery);

          if (searchResults.length > 0) {
            // Score jobs with AI
            const scoredJobs = await scoreBatchJobs(searchResults, parsedCV);

            // Save results
            for (const job of scoredJobs) {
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
              .set({ status: "completed", totalResults: scoredJobs.length, completedAt: new Date() })
              .where(eq(jobSearches.id, searchId));

            // Send results to user
            await sendJobResults(phone, scoredJobs);
          } else {
            await db
              .update(jobSearches)
              .set({ status: "completed", totalResults: 0, completedAt: new Date() })
              .where(eq(jobSearches.id, searchId));

            await sendWhatsAppMessage(
              phone,
              "No encontre empleos disponibles que coincidan con tu perfil en este momento en Toluca, Metepec, Lerma o San Mateo Atenco.\n\nTe recomiendo:\n• Revisar tu CV con mas detalles de tus habilidades\n• Intentar con un enfoque diferente\n\nPuedes enviarme otro CV cuando quieras."
            );
          }

          return { success: true, action: "cv_processed", cvId };
        } catch (err) {
          console.error("Error processing CV:", err);
          await sendWhatsAppMessage(phone, "Hubo un error procesando tu CV. Por favor intenta de nuevo mas tarde o envia otro archivo.");
          return { success: false, error: String(err) };
        }
      }

      // Handle text message (not a CV)
      if (input.Body) {
        await sendWhatsAppMessage(
          phone,
          `Recibi tu mensaje. Para buscar empleos, enviame tu CV en PDF o Word (.docx).\n\nPuedes escribir inicio para ver el mensaje de bienvenida.`
        );
      }

      return { success: true, action: "message_received" };
    }),

  getHistory: publicQuery
    .input(z.object({
      phone: z.string(),
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(100).default(50),
    }))
    .query(async ({ input }) => {
      const db = getDb();
      const offset = (input.page - 1) * input.limit;

      const messages = await db
        .select()
        .from(whatsappMessages)
        .where(eq(whatsappMessages.phone, input.phone))
        .orderBy(desc(whatsappMessages.createdAt))
        .limit(input.limit)
        .offset(offset);

      return messages;
    }),

  getConversations: publicQuery
    .input(z.object({
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(50).default(20),
    }).optional())
    .query(async ({ input }) => {
      const db = getDb();
      const page = input?.page || 1;
      const limit = input?.limit || 20;
      const offset = (page - 1) * limit;

      // Get latest message per phone number
      const latestMessages = await db
        .select({
          phone: whatsappMessages.phone,
          lastMessage: sql<string>`MAX(${whatsappMessages.createdAt})`,
          messageCount: sql<number>`count(*)`,
          lastDirection: whatsappMessages.direction,
          lastBody: whatsappMessages.message,
        })
        .from(whatsappMessages)
        .groupBy(whatsappMessages.phone)
        .orderBy(desc(sql`MAX(${whatsappMessages.createdAt})`))
        .limit(limit)
        .offset(offset);

      // Get user info for each conversation
      const conversations = await Promise.all(
        latestMessages.map(async (msg) => {
          const user = await db
            .select()
            .from(botUsers)
            .where(eq(botUsers.phone, msg.phone))
            .limit(1);

          return {
            ...msg,
            user: user[0] || null,
          };
        })
      );

      return conversations;
    }),

  getStats: publicQuery.query(async () => {
    const db = getDb();
    const total = await db.select({ count: sql<number>`count(*)` }).from(whatsappMessages);
    const incoming = await db
      .select({ count: sql<number>`count(*)` })
      .from(whatsappMessages)
      .where(eq(whatsappMessages.direction, "incoming"));
    const outgoing = await db
      .select({ count: sql<number>`count(*)` })
      .from(whatsappMessages)
      .where(eq(whatsappMessages.direction, "outgoing"));

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(whatsappMessages)
      .where(sql`createdAt >= ${today}`);

    return {
      total: total[0]?.count || 0,
      incoming: incoming[0]?.count || 0,
      outgoing: outgoing[0]?.count || 0,
      today: todayCount[0]?.count || 0,
    };
  }),

  sendMessage: adminQuery
    .input(z.object({
      phone: z.string(),
      message: z.string().min(1),
    }))
    .mutation(async ({ input }) => {
      await sendWhatsAppMessage(input.phone, input.message);

      // Save outgoing message
      const db = getDb();
      await db.insert(whatsappMessages).values({
        phone: input.phone,
        message: input.message,
        direction: "outgoing",
        messageType: "text",
        status: "processed",
      });

      return { success: true };
    }),
});
