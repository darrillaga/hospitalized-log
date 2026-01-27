import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { runWithAuditContext } from "@/lib/modules/audit/services/audit-context.service";

// GET /api/webhooks/whatsapp - Verify webhook
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;

  if (mode === "subscribe" && token === verifyToken) {
    console.log("WhatsApp webhook verified");
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

interface WhatsAppMessage {
  from: string;
  id: string;
  timestamp: string;
  type: string;
  text?: {
    body: string;
  };
  image?: {
    id: string;
    mime_type: string;
    sha256: string;
  };
}

interface WhatsAppWebhookEntry {
  id: string;
  changes: Array<{
    value: {
      messaging_product: string;
      metadata: {
        display_phone_number: string;
        phone_number_id: string;
      };
      messages?: WhatsAppMessage[];
    };
    field: string;
  }>;
}

interface WhatsAppWebhookPayload {
  object: string;
  entry: WhatsAppWebhookEntry[];
}

// POST /api/webhooks/whatsapp - Receive messages
export async function POST(request: NextRequest) {
  try {
    const body: WhatsAppWebhookPayload = await request.json();

    if (body.object !== "whatsapp_business_account") {
      return NextResponse.json({ error: "Invalid object" }, { status: 400 });
    }

    for (const entry of body.entry) {
      for (const change of entry.changes) {
        if (change.field !== "messages") continue;

        const messages = change.value.messages ?? [];

        for (const message of messages) {
          await runWithAuditContext(
            {
              userId: null,
              userEmail: null,
              source: "WEBHOOK",
              requestPath: "/api/webhooks/whatsapp",
            },
            () => processMessage(message)
          );
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("WhatsApp webhook error:", error);
    return NextResponse.json(
      { error: "Failed to process webhook" },
      { status: 500 }
    );
  }
}

async function processMessage(message: WhatsAppMessage) {
  try {
    // Check if message already processed
    const existing = await prisma.whatsAppMessage.findUnique({
      where: { messageId: message.id },
    });

    if (existing) {
      console.log(`Message ${message.id} already processed`);
      return;
    }

    // Get message body
    let body = "";
    const mediaUrl: string | null = null;

    if (message.type === "text" && message.text) {
      body = message.text.body;
    } else if (message.type === "image" && message.image) {
      body = "[Imagen recibida]";
      // TODO: Download media using WhatsApp API
      // mediaUrl = await downloadMedia(message.image.id);
    } else {
      body = `[${message.type} recibido]`;
    }

    // Store the message
    const whatsappMessage = await prisma.whatsAppMessage.create({
      data: {
        from: message.from,
        body,
        mediaUrl,
        messageId: message.id,
        receivedAt: new Date(parseInt(message.timestamp) * 1000),
      },
    });

    // Try to create a note from the message
    await createNoteFromMessage(whatsappMessage.id, body);

    console.log(`Processed WhatsApp message ${message.id}`);
  } catch (error) {
    console.error(`Failed to process message ${message.id}:`, error);
  }
}

async function createNoteFromMessage(whatsappMessageId: string, body: string) {
  try {
    // Get the first patient (free tier = single patient)
    const patient = await prisma.patient.findFirst({
      orderBy: { createdAt: "asc" },
    });

    if (!patient) {
      console.log("No patient found, cannot create note");
      return;
    }

    // Get or create a system user for WhatsApp notes
    let systemUser = await prisma.user.findFirst({
      where: { email: "whatsapp@system.local" },
    });

    if (!systemUser) {
      systemUser = await prisma.user.create({
        data: {
          email: "whatsapp@system.local",
          name: "WhatsApp",
        },
      });
    }

    // Create the note
    const note = await prisma.note.create({
      data: {
        patientId: patient.id,
        authorId: systemUser.id,
        content: body,
        type: "TEXT",
      },
    });

    // Link the note to the WhatsApp message
    await prisma.whatsAppMessage.update({
      where: { id: whatsappMessageId },
      data: {
        processed: true,
        createdNoteId: note.id,
      },
    });

    console.log(`Created note ${note.id} from WhatsApp message`);
  } catch (error) {
    console.error("Failed to create note from WhatsApp message:", error);
  }
}
