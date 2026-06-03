import { openai } from "@ai-sdk/openai";
import { generateObject } from "ai";
import { z } from "zod";
import type { ParsedCV } from "./cvParser";
import type { JobResult } from "./jobSearch";

export async function generateSearchQuery(cv: ParsedCV): Promise<string> {
  try {
    const { object } = await generateObject({
      model: openai("gpt-4o-mini"),
      schema: z.object({ query: z.string() }),
      prompt: `Genera una query de búsqueda de empleo optimizada en español mexicano basada en este perfil:\n` +
        `Título: ${cv.careerTitle}\n` +
        `Habilidades: ${cv.skills.join(", ")}\n` +
        `Experiencia: ${cv.yearsOfExperience}\n` +
        `Resumen: ${cv.summary}\n\n` +
        `La query debe ser corta (2-5 palabras clave) y en español. Incluye el puesto principal y habilidades clave. No incluyas la ubicación.`,
      temperature: 0.3,
    });

    return object.query;
  } catch (err) {
    console.error("Error generating search query:", err);
    return cv.careerTitle || cv.skills.slice(0, 3).join(" ") || "empleo";
  }
}

export async function calculateRelevance(job: JobResult, cv: ParsedCV): Promise<number> {
  try {
    const { object } = await generateObject({
      model: openai("gpt-4o-mini"),
      schema: z.object({ score: z.number().min(0).max(100) }),
      prompt: `Evalúa qué tan relevante es esta oferta de empleo para el candidato.\n\n` +
        `CANDIDATO:\n` +
        `Título: ${cv.careerTitle}\n` +
        `Habilidades: ${cv.skills.join(", ")}\n` +
        `Experiencia: ${cv.experience.join("; ")}\n\n` +
        `EMPLEO:\n` +
        `Título: ${job.title}\n` +
        `Empresa: ${job.company}\n` +
        `Descripción: ${job.description?.substring(0, 500)}\n` +
        `Requisitos: ${job.requirements?.substring(0, 300)}\n\n` +
        `Responde con un score del 0 al 100 donde:\n` +
        `- 80-100: Muy relevante, el puesto coincide casi perfectamente\n` +
        `- 50-79: Moderadamente relevante, algunas coincidencias\n` +
        `- 0-49: Poco relevante, poca o ninguna coincidencia`,
      temperature: 0.2,
    });

    return object.score;
  } catch (err) {
    console.error("Error calculating relevance:", err);
    return 50; // Default medium score
  }
}

export async function scoreBatchJobs(jobs: JobResult[], cv: ParsedCV): Promise<JobResult[]> {
  // Score jobs in parallel batches of 3 to avoid rate limits
  const scored: JobResult[] = [];
  const batchSize = 3;

  for (let i = 0; i < jobs.length; i += batchSize) {
    const batch = jobs.slice(i, i + batchSize);
    const batchPromises = batch.map(async (job) => {
      const score = await calculateRelevance(job, cv);
      return { ...job, relevanceScore: score };
    });

    const batchResults = await Promise.all(batchPromises);
    scored.push(...batchResults);
  }

  // Sort by relevance score descending
  return scored.sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0));
}
