import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { getAuthenticatedUser, unauthorized, badRequest, serverError } from "@/lib/api-utils";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return badRequest("No file provided");
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return badRequest("Invalid file type. Allowed: JPEG, PNG, WebP, HEIC");
    }

    if (file.size > MAX_SIZE) {
      return badRequest("File too large. Maximum size: 10MB");
    }

    const timestamp = Date.now();
    const filename = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const pathname = `medications/${user.id}/${timestamp}-${filename}`;

    const blob = await put(pathname, file, {
      access: "public",
    });

    return NextResponse.json({ url: blob.url }, { status: 201 });
  } catch (error) {
    console.error("Medication image upload error:", error);
    return serverError("Failed to upload image");
  }
}
