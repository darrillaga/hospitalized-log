import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const session = await getServerSession(authOptions);
  const { locale } = await params;

  // If logged in, redirect to dashboard
  if (session) {
    redirect(`/${locale}/dashboard`);
  }

  // If not logged in, redirect to login
  redirect(`/${locale}/login`);
}
