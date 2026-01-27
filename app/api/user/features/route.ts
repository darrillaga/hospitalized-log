import { NextResponse } from "next/server";
import { getAuthenticatedUser, unauthorized, serverError } from "@/lib/api-utils";
import { getUserFeatures } from "@/lib/feature-flags";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const features = await getUserFeatures(user.id);
    return NextResponse.json(features);
  } catch (error) {
    console.error("Failed to get user features:", error);
    return serverError("Failed to get user features");
  }
}
