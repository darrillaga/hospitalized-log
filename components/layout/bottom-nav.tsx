"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { usePatient } from "@/components/providers/patient-provider";
import { Home, FileText, Stethoscope, Pill, Bot } from "lucide-react";

// Patient-scoped nav items
const patientNavItems = [
  { href: "/dashboard", icon: Home, labelKey: "home" },
  { href: "/notes", icon: FileText, labelKey: "notes" },
  { href: "/rounds", icon: Stethoscope, labelKey: "rounds" },
  { href: "/medications", icon: Pill, labelKey: "medications" },
  { href: "/chat", icon: Bot, labelKey: "chat" },
];

export function BottomNav() {
  const pathname = usePathname();
  const t = useTranslations("Navigation");

  // Extract the locale from the pathname
  const locale = pathname.split("/")[1] ?? "es";

  // Get current patient from context
  let currentPatientId: string | null = null;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const { currentPatient, patients } = usePatient();
    currentPatientId = currentPatient?.id ?? patients[0]?.id ?? null;
  } catch {
    // PatientProvider might not be available
    // Extract patientId from URL if in patient-scoped route
    const patientIdMatch = pathname.match(/\/p\/([^/]+)/);
    currentPatientId = patientIdMatch?.[1] ?? null;
  }

  // Build patient-scoped href
  const getPatientHref = (path: string) => {
    if (currentPatientId) {
      return `/${locale}/p/${currentPatientId}${path}`;
    }
    return `/${locale}${path}`;
  };

  // Check if current path is patient-scoped
  const isPatientScopedRoute = pathname.includes("/p/");

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background md:hidden">
      <div className="flex h-16 items-center justify-around">
        {patientNavItems.map((item) => {
          const href = getPatientHref(item.href);
          const isActive = isPatientScopedRoute
            ? pathname.includes(item.href)
            : pathname.startsWith(`/${locale}${item.href}`);

          return (
            <Link
              key={item.href}
              href={href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 px-3 py-2 text-xs",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              <span>{t(item.labelKey)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
