import { getDb } from "../api/queries/connection";
import { botSettings } from "./schema";

async function seed() {
  const db = getDb();

  const settings = [
    { key: "welcome_message", value: "¡Hola! Soy JobBot MX 🤖.\n\nEnvíame tu CV en PDF o Word y buscaré empleos para ti en Toluca, Metepec, Lerma y San Mateo Atenco.\n\nSolo envíame tu currículum y haré el resto." },
    { key: "max_jobs_per_search", value: "10" },
    { key: "auto_send_jobs", value: "true" },
    { key: "search_timeout", value: "30" },
    { key: "source_linkedin", value: "true" },
    { key: "source_indeed", value: "true" },
    { key: "source_computrabajo", value: "true" },
    { key: "source_bumeran", value: "true" },
    { key: "source_google_jobs", value: "true" },
    { key: "location_toluca", value: "true" },
    { key: "location_metepc", value: "true" },
    { key: "location_lerma", value: "true" },
    { key: "location_san_mateo_atenco", value: "true" },
    { key: "ai_model", value: "gpt-4o-mini" },
    { key: "ai_temperature", value: "0.3" },
    { key: "bot_name", value: "JobBot MX" },
    { key: "system_prompt_cv", value: "Eres un experto en recursos humanos y reclutamiento en México. Analiza el siguiente currículum y extrae la información estructurada. Responde ÚNICAMENTE en formato JSON válido con esta estructura:\n{\n  \"name\": \"nombre completo\",\n  \"email\": \"correo electrónico\",\n  \"phone\": \"teléfono\",\n  \"careerTitle\": \"título profesional o puesto deseado\",\n  \"skills\": [\"habilidad1\", \"habilidad2\"],\n  \"experience\": [\"empresa - puesto - periodo\", \"empresa2 - puesto2 - periodo2\"],\n  \"education\": [\"institución - carrera - año\", \"institución2 - carrera2 - año2\"],\n  \"languages\": [\"idioma1\", \"idioma2\"],\n  \"summary\": \"resumen profesional breve\",\n  \"searchKeywords\": \"palabras clave optimizadas para búsqueda de empleo\",\n  \"yearsOfExperience\": \"años de experiencia como número o rango\"\n}" },
  ];

  for (const s of settings) {
    await db
      .insert(botSettings)
      .values(s)
      .onDuplicateKeyUpdate({ set: { value: s.value } });
  }

  console.log("Seed complete: bot settings inserted/updated.");
}

seed().catch(console.error);
