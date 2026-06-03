import twilio from "twilio";
import type { JobResult } from "./jobSearch";

const accountSid = process.env.TWILIO_ACCOUNT_SID || "";
const authToken = process.env.TWILIO_AUTH_TOKEN || "";
const whatsappNumber = process.env.TWILIO_WHATSAPP_NUMBER || "whatsapp:+14155238886";

const client = twilio(accountSid, authToken);

export async function sendWhatsAppMessage(to: string, message: string): Promise<void> {
  try {
    const formattedTo = to.startsWith("whatsapp:") ? to : `whatsapp:${to}`;
    await client.messages.create({
      from: whatsappNumber,
      to: formattedTo,
      body: message,
    });
  } catch (err) {
    console.error("Error sending WhatsApp message:", err);
    throw err;
  }
}

export async function sendJobResults(phone: string, jobs: JobResult[]): Promise<void> {
  try {
    if (jobs.length === 0) {
      await sendWhatsAppMessage(
        phone,
        "No encontré empleos disponibles en tu área en este momento. 😕\n\nTe avisaré cuando haya nuevas oportunidades. Puedes intentar con otro CV o términos de búsqueda diferentes."
      );
      return;
    }

    // Header message
    const headerMsg = `¡Listo! Encontré *${jobs.length}* empleo(s) que podrían interesarte en *Toluca, Metepec, Lerma y San Mateo Atenco* 🎯\n\nAquí están los mejores resultados:`;
    await sendWhatsAppMessage(phone, headerMsg);

    // Send top 5 jobs individually for better readability
    const topJobs = jobs.slice(0, 5);
    for (let i = 0; i < topJobs.length; i++) {
      const job = topJobs[i];
      const salaryInfo = job.salary ? `💰 ${job.salary}\n` : "";
      const typeInfo = job.jobType ? `⏰ ${job.jobType}\n` : "";

      const jobMessage = `*${i + 1}. ${job.title}*\n` +
        `🏢 ${job.company}\n` +
        `📍 ${job.location}\n` +
        `${salaryInfo}${typeInfo}` +
        `🔗 ${job.sourceUrl || "Ver oferta"}\n\n` +
        (job.description ? `${job.description.substring(0, 200)}${job.description.length > 200 ? "..." : ""}` : "");

      await sendWhatsAppMessage(phone, jobMessage);
    }

    // Footer message
    const remaining = jobs.length - topJobs.length;
    if (remaining > 0) {
      await sendWhatsAppMessage(
        phone,
        `Y *${remaining}* resultado(s) más disponible(s). Revisa el panel de empleos para ver todos.\n\n¿Quieres que busque algo más específico? Solo dímelo. 🚀`
      );
    } else {
      await sendWhatsAppMessage(
        phone,
        "Esos son todos los resultados por ahora. ¡Mucha suerte en tu búsqueda! 🍀\n\n¿Necesitas algo más?"
      );
    }
  } catch (err) {
    console.error("Error sending job results:", err);
    throw err;
  }
}

export async function sendWelcomeMessage(phone: string, botName: string = "JobBot MX"): Promise<void> {
  const message = `¡Hola! Soy *${botName}* 🤖\n\n` +
    `Soy tu asistente para encontrar empleo en el área de *Toluca, Metepec, Lerma y San Mateo Atenco*.\n\n` +
    `📄 *Envíame tu CV* en formato PDF o Word y haré lo siguiente:\n` +
    `1️⃣ Analizaré tu perfil profesional\n` +
    `2️⃣ Buscaré empleos en LinkedIn, Indeed, Computrabajo, Bumerán y Google Jobs\n` +
    `3️⃣ Te enviaré las mejores oportunidades que coincidan con tu perfil\n\n` +
    `¡Empecemos! Envíame tu currículum. 📎`;

  await sendWhatsAppMessage(phone, message);
}

export function validateTwilioRequest(
  url: string,
  params: Record<string, unknown>,
  signature: string
): boolean {
  if (!authToken) return true; // Allow in dev mode
  return twilio.validateRequest(authToken, signature, url, params);
}

export interface TwilioWebhookBody {
  From: string;
  Body?: string;
  MediaUrl0?: string;
  MediaContentType0?: string;
  NumMedia?: string;
  ProfileName?: string;
  MessageSid: string;
}
