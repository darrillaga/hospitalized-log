/**
 * WhatsApp Cloud API Integration
 * Sends messages via Meta's WhatsApp Business Cloud API
 */

interface WhatsAppConfig {
  phoneNumberId: string;
  accessToken: string;
}

interface SendMessageResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

interface TemplateComponent {
  type: "header" | "body" | "button";
  parameters: Array<{
    type: "text" | "currency" | "date_time" | "image" | "document" | "video";
    text?: string;
  }>;
}

interface SendTemplateParams {
  to: string;
  templateName: string;
  languageCode: string;
  components?: TemplateComponent[];
}

interface SendTextParams {
  to: string;
  text: string;
}

function getConfig(): WhatsAppConfig | null {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId || !accessToken) {
    return null;
  }

  return { phoneNumberId, accessToken };
}

/**
 * Send a text message via WhatsApp
 */
export async function sendTextMessage(
  params: SendTextParams
): Promise<SendMessageResult> {
  const config = getConfig();

  if (!config) {
    return { success: false, error: "WhatsApp not configured" };
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v18.0/${config.phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: params.to,
          type: "text",
          text: {
            preview_url: false,
            body: params.text,
          },
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("WhatsApp API error:", data);
      return {
        success: false,
        error: data.error?.message || "Failed to send message",
      };
    }

    return {
      success: true,
      messageId: data.messages?.[0]?.id,
    };
  } catch (error) {
    console.error("WhatsApp send error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Send a template message via WhatsApp
 */
export async function sendTemplateMessage(
  params: SendTemplateParams
): Promise<SendMessageResult> {
  const config = getConfig();

  if (!config) {
    return { success: false, error: "WhatsApp not configured" };
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v18.0/${config.phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: params.to,
          type: "template",
          template: {
            name: params.templateName,
            language: {
              code: params.languageCode,
            },
            components: params.components,
          },
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("WhatsApp API error:", data);
      return {
        success: false,
        error: data.error?.message || "Failed to send template",
      };
    }

    return {
      success: true,
      messageId: data.messages?.[0]?.id,
    };
  } catch (error) {
    console.error("WhatsApp send error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Format a phone number for WhatsApp (remove spaces, dashes, and ensure country code)
 */
export function formatPhoneNumber(phone: string): string {
  // Remove all non-numeric characters except +
  let cleaned = phone.replace(/[^\d+]/g, "");

  // If starts with +, remove it for the API
  if (cleaned.startsWith("+")) {
    cleaned = cleaned.substring(1);
  }

  return cleaned;
}

/**
 * Send a round reminder notification
 */
export async function sendRoundReminder(params: {
  to: string;
  patientName: string;
  doctorName: string;
  specialty?: string;
  scheduledTime: Date;
}): Promise<SendMessageResult> {
  const timeFormatter = new Intl.DateTimeFormat("es", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const dateFormatter = new Intl.DateTimeFormat("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const time = timeFormatter.format(params.scheduledTime);
  const date = dateFormatter.format(params.scheduledTime);

  const specialtyText = params.specialty ? ` (${params.specialty})` : "";

  const message = `Recordatorio de Ronda Medica

Paciente: ${params.patientName}
Medico: Dr. ${params.doctorName}${specialtyText}
Fecha: ${date}
Hora: ${time}

Esta es una notificacion automatica del sistema de coordinacion de cuidados hospitalarios.`;

  return sendTextMessage({
    to: formatPhoneNumber(params.to),
    text: message,
  });
}

/**
 * Check if WhatsApp is configured
 */
export function isWhatsAppConfigured(): boolean {
  return getConfig() !== null;
}
