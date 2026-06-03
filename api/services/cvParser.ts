import { createRequire } from "module";
import mammoth from "mammoth";
import { openai } from "@ai-sdk/openai";
import { generateObject } from "ai";
import { z } from "zod";

export interface ParsedCV {
  name: string;
  email: string;
  phone: string;
  careerTitle: string;
  skills: string[];
  experience: string[];
  education: string[];
  languages: string[];
  summary: string;
  searchKeywords: string;
  yearsOfExperience: string;
}

const cvSchema = z.object({
  name: z.string().describe("Nombre completo del candidato"),
  email: z.string().describe("Correo electrónico"),
  phone: z.string().describe("Teléfono de contacto"),
  careerTitle: z.string().describe("Título profesional o puesto deseado"),
  skills: z.array(z.string()).describe("Lista de habilidades técnicas y blandas"),
  experience: z.array(z.string()).describe("Experiencia laboral en formato: empresa - puesto - periodo"),
  education: z.array(z.string()).describe("Educación en formato: institución - carrera - año"),
  languages: z.array(z.string()).describe("Idiomas que domina"),
  summary: z.string().describe("Resumen profesional breve"),
  searchKeywords: z.string().describe("Palabras clave optimizadas para búsqueda de empleo"),
  yearsOfExperience: z.string().describe("Años de experiencia"),
});

// Use createRequire to import CommonJS module in ESM
const require = createRequire(import.meta.url);

interface PDFParseResult {
  text: string;
  numpages: number;
  info: Record<string, unknown>;
  metadata: Record<string, unknown>;
  version: string;
}

export async function extractFromPDF(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfParse = require("pdf-parse") as any;
    const result: PDFParseResult = await pdfParse(buffer);
    return result.text || "";
  } catch (err) {
    throw new Error(`Error extracting PDF: ${err instanceof Error ? err.message : "Unknown error"}`);
  }
}

export async function extractFromDOCX(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  } catch (err) {
    throw new Error(`Error extracting DOCX: ${err instanceof Error ? err.message : "Unknown error"}`);
  }
}

export async function parseWithAI(text: string): Promise<ParsedCV> {
  try {
    const systemPrompt = `Eres un experto en recursos humanos y reclutamiento en México. Analiza el siguiente currículum y extrae la información estructurada. El CV puede estar en español mexicano. Extrae toda la información relevante incluyendo habilidades, experiencia, educación y datos de contacto.`;

    const { object } = await generateObject({
      model: openai("gpt-4o-mini"),
      schema: cvSchema,
      system: systemPrompt,
      prompt: `Analiza el siguiente currículum y extrae toda la información relevante. Si algún campo no está presente, usa una cadena vacía o array vacío según corresponda.\n\n---\n\n${text.substring(0, 8000)}`,
      temperature: 0.3,
    });

    return object as ParsedCV;
  } catch (err) {
    console.error("AI parsing error:", err);
    return {
      name: "",
      email: "",
      phone: "",
      careerTitle: "",
      skills: [],
      experience: [],
      education: [],
      languages: [],
      summary: "No se pudo analizar el CV automáticamente.",
      searchKeywords: text.substring(0, 200),
      yearsOfExperience: "",
    };
  }
}
