import { NextRequest, NextResponse } from "next/server";
import { triggerRemindersCommand } from "@/lib/modules/notification/notification.module";

// POST /api/notifications/trigger-reminders
// Called by cron job, uses CRON_SECRET auth
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await triggerRemindersCommand(
      {},
      { user: null, patientAccess: null }
    );
    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to trigger reminders:", error);
    return NextResponse.json(
      { error: "Failed to trigger reminders" },
      { status: 500 }
    );
  }
}
